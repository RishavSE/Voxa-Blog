const express = require("express");
const multer = require("multer");
const { cloudinary } = require("../utils/Cloudnary");
const Blog = require("../models/Blogs");
const { v4: uuidv4 } = require("uuid"); 

const router = express.Router();
const memoryStorage = multer.memoryStorage();
const upload = multer({ storage: memoryStorage });
const generateImageUpload = multer({
  storage: memoryStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
});


router.get("/", async (req, res) => {
  try {
    const { email } = req.query;
    const blogs = await Blog.find(email ? { email } : {}).sort({ createdAt: -1 });
    res.json(blogs);
  } catch (err) {
    console.error("GET /blogs error:", err);
    res.status(500).json({ error: "Failed to fetch blogs" });
  }
});

router.post("/generate", (req, res, next) => {
  generateImageUpload.single("image")(req, res, (err) => {
    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "Image must be 10 MB or smaller." });
    }

    if (err) return next(err);
    next();
  });
}, async (req, res) => {
  const { prompt } = req.body;

  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ error: "AI generation is not configured." });
  }

  if (!req.file || !req.file.mimetype.startsWith("image/")) {
    return res.status(400).json({ error: "Please upload an image." });
  }

  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ error: "Please enter a prompt." });
  }

  if (prompt.length > 2000) {
    return res.status(400).json({ error: "Prompt must be 2000 characters or fewer." });
  }

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        signal: AbortSignal.timeout(60000),
        body: JSON.stringify({
          contents: [{
            parts: [
              {
                text: `Create a blog draft based on the provided image and this user direction: ${prompt.trim()}\n\nReturn a compelling, accurate title, a concise meta description, and a complete blog body. Do not invent details that cannot reasonably be inferred from the image or direction. Format the body as plain text with paragraphs separated by blank lines.`,
              },
              {
                inline_data: {
                  mime_type: req.file.mimetype,
                  data: req.file.buffer.toString("base64"),
                },
              },
            ],
          }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                title: { type: "STRING" },
                description: { type: "STRING" },
                content: { type: "STRING" },
              },
              required: ["title", "description", "content"],
            },
          },
        }),
      },
    );

    if (!response.ok) {
      console.error("Gemini API request failed with status:", response.status);
      return res.status(502).json({ error: "AI generation failed. Please try again." });
    }

    const result = await response.json();
    const generatedText = result.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    if (!generatedText) {
      return res.status(502).json({ error: "AI did not return a blog draft. Please try again." });
    }

    const draft = JSON.parse(generatedText);
    if (
      typeof draft.title !== "string" ||
      typeof draft.description !== "string" ||
      typeof draft.content !== "string" ||
      !draft.title.trim() ||
      !draft.content.trim()
    ) {
      return res.status(502).json({ error: "AI returned an incomplete blog draft. Please try again." });
    }

    res.json({
      title: draft.title.trim(),
      description: draft.description.trim(),
      content: draft.content.trim(),
    });
  } catch (err) {
    console.error("POST /blogs/generate failed:", err.name);
    res.status(502).json({ error: "AI generation failed. Please try again." });
  }
});


router.post("/", upload.single("media"), async (req, res) => {
  try {
    let mediaUrl = null;

    if (req.file) {
      const base64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;
      const uploadRes = await cloudinary.uploader.upload(base64, {
        folder: "voxablogs",
        resource_type: "auto",
      });
      mediaUrl = uploadRes.secure_url;
    }

    const newBlog = new Blog({
      title: req.body.title,
      description: req.body.description,
      content: JSON.parse(req.body.content),
      mediaUrl,
      email: req.body.email,
      createdAt: new Date(),
      likes: 0,
      likedUsers: [],
      comments: [],
    });

    const saved = await newBlog.save();
    res.status(201).json(saved);
  } catch (err) {
    console.error("POST /blogs error:", err);
    res.status(500).json({ error: "Failed to post blog" });
  }
});


router.post("/:id/like", async (req, res) => {
  try {
    const { userId } = req.body;

    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ error: "Blog not found" });
    }

    const alreadyLiked = blog.likedUsers.includes(userId);

    if (alreadyLiked) {
      
      blog.likedUsers = blog.likedUsers.filter(
        (id) => id.toString() !== userId
      );
      blog.likes -= 1;
    } else {
     
      blog.likedUsers.push(userId);
      blog.likes += 1;
    }

    await blog.save();

    res.json({
      liked: !alreadyLiked,
      likes: blog.likes,
    });

  } catch (err) {
    console.error("POST /blogs/:id/like error:", err);
    res.status(500).json({ error: "Failed to like blog" });
  }
});



router.post("/:id/comment", async (req, res) => {
  try {
    console.log("🔵 Comment POST body:", req.body);
    const { userId, userName, text } = req.body;

    if (!text || !userId || !userName) {
      return res.status(400).json({ error: "Missing data" });
    }

    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).json({ error: "Blog not found" });

    const newComment = {
      userId,
      userName,
      text,
      timestamp: new Date(),
    };

    blog.comments.push(newComment);
    await blog.save();
   res.status(201).json(
      blog.comments[blog.comments.length - 1]
    );
  } catch (err) {
    console.error("❌ POST /blogs/:id/comment error:", err);
    res.status(500).json({ error: "Failed to add comment" });
  }
});


router.delete("/:id/comment/:commentId", async (req, res) => {
  try {
    const { userId } = req.query; 

    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).json({ error: "Blog not found" });

    const comment = blog.comments.find(
      (c) => c._id.toString() === req.params.commentId 
    );
    if (!comment) return res.status(404).json({ error: "Comment not found" });

    if (comment.userId !== userId) {
      return res
        .status(403)
        .json({ error: "You can only delete your own comment" });
    }

    blog.comments = blog.comments.filter(
      (c) => c._id.toString() !== req.params.commentId 
    );

    await blog.save();
    res.json({ message: "Comment deleted" });
  } catch (err) {
    console.error("DELETE comment error:", err);
    res.status(500).json({ error: "Failed to delete comment" });
  }
});


router.put("/:id", async (req, res) => {
  try {
    const { title, description, content } = req.body;

    const updated = await Blog.findByIdAndUpdate(
      req.params.id,
      {
        title,
        description,
        content: JSON.parse(content),
      },
      { new: true }
    );

    if (!updated) return res.status(404).json({ error: "Blog not found" });

    res.json(updated);
  } catch (err) {
    console.error("PUT /blogs/:id error:", err);
    res.status(500).json({ error: "Failed to update blog" });
  }
});


router.delete("/:id", async (req, res) => {
  try {
    const blog = await Blog.findByIdAndDelete(req.params.id);
    if (!blog) return res.status(404).json({ error: "Blog not found" });

    res.json({ message: "Blog deleted successfully" });
  } catch (err) {
    console.error("DELETE /blogs/:id error:", err);
    res.status(500).json({ error: "Failed to delete blog" });
  }
});

module.exports = router;
