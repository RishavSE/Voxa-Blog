import React, { useEffect, useState, useRef } from "react";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import { ListNode, ListItemNode } from "@lexical/list";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $createParagraphNode, $createTextNode, $getRoot } from "lexical";
import ToolbarPlugin from "./ToolbarPlugin";
import "./createblog.css";
import API from "../api";

const editorConfig = {
  namespace: "VoxaBlogEditor",
  theme: {
    paragraph: "editor-paragraph",
  },
  onError: (error) => console.error("Lexical error:", error),
  nodes: [HeadingNode, ListNode, ListItemNode, QuoteNode],
};

const GeneratedContentPlugin = ({ draft }) => {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    if (!draft) return;

    editor.update(() => {
      const root = $getRoot();
      root.clear();

      draft.content
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean)
        .forEach((paragraph) => {
          const paragraphNode = $createParagraphNode();
          paragraphNode.append($createTextNode(paragraph));
          root.append(paragraphNode);
        });
    });
  }, [draft, editor]);

  return null;
};

const MyBlogs = ({ theme }) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [generationPrompt, setGenerationPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedDraft, setGeneratedDraft] = useState(null);
  const [editorContent, setEditorContent] = useState(null);
  const [editorKey, setEditorKey] = useState(Date.now());

  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState(null);
  const [isEditingImage, setIsEditingImage] = useState(false);
  const [cropAspectRatio, setCropAspectRatio] = useState("4:3");
  const [cropZoom, setCropZoom] = useState(1);
  const [cropPosition, setCropPosition] = useState({ x: 50, y: 50 });
  const [isApplyingCrop, setIsApplyingCrop] = useState(false);

  const [saved, setSaved] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [toast, setToast] = useState({
    show: false,
    type: "",
    message: "",
  });

  const fileInputRef = useRef(null);

  useEffect(
    () => () => {
      if (mediaPreviewUrl) {
        URL.revokeObjectURL(mediaPreviewUrl);
      }
    },
    [mediaPreviewUrl],
  );

  const showToast = (message, type = "success") => {
    setToast({
      show: true,
      type,
      message,
    });

    setTimeout(() => {
      setToast({
        show: false,
        type: "",
        message: "",
      });
    }, 3000);
  };

  const handleEditorChange = (editorState) => {
    editorState.read(() => {
      setEditorContent(editorState.toJSON());
      setSaved(false);
    });
  };

  const selectMediaFile = (file) => {
    setMediaFile(file);
    setMediaPreviewUrl(URL.createObjectURL(file));
    setIsEditingImage(false);
    setCropAspectRatio("4:3");
    setCropZoom(1);
    setCropPosition({ x: 50, y: 50 });
    setSaved(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      showToast("Please upload an image or video file.", "error");
      e.target.value = "";
      return;
    }

    selectMediaFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      showToast("Please upload an image or video file.", "error");
      return;
    }

    selectMediaFile(file);
  };

  const handleRemoveMedia = () => {
    setMediaFile(null);
    setMediaPreviewUrl(null);
    setIsEditingImage(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setSaved(false);
  };

  const handleApplyImageCrop = async () => {
    if (!mediaFile) return;

    setIsApplyingCrop(true);
    try {
      const image = await createImageBitmap(mediaFile);
      const aspectRatio = cropAspectRatio
        .split(":")
        .map(Number)
        .reduce((width, height) => width / height);
      let cropWidth = image.width;
      let cropHeight = image.height;

      if (image.width / image.height > aspectRatio) {
        cropWidth = image.height * aspectRatio;
      } else {
        cropHeight = image.width / aspectRatio;
      }

      cropWidth /= cropZoom;
      cropHeight /= cropZoom;

      const cropX = Math.min(
        Math.max(0, (cropPosition.x / 100) * image.width - cropWidth / 2),
        image.width - cropWidth,
      );
      const cropY = Math.min(
        Math.max(0, (cropPosition.y / 100) * image.height - cropHeight / 2),
        image.height - cropHeight,
      );
      const outputScale = Math.min(1, 2400 / cropWidth, 2400 / cropHeight);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(cropWidth * outputScale));
      canvas.height = Math.max(1, Math.round(cropHeight * outputScale));
      const context = canvas.getContext("2d");

      if (!context) {
        image.close();
        throw new Error("Could not prepare the image editor.");
      }

      context.drawImage(
        image,
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        0,
        0,
        canvas.width,
        canvas.height,
      );
      image.close();

      const outputType = mediaFile.type === "image/jpeg" ? "image/jpeg" : "image/png";
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, outputType, 0.92),
      );

      if (!blob) {
        throw new Error("Could not export the edited image.");
      }

      const extension = outputType === "image/jpeg" ? "jpg" : "png";
      const fileName = mediaFile.name.replace(/\.[^.]+$/, "");
      const editedFile = new File([blob], `${fileName}-cropped.${extension}`, {
        type: outputType,
      });

      selectMediaFile(editedFile);
      showToast("Image crop applied.");
    } catch (error) {
      console.error("Image crop error:", error);
      showToast(error.message || "Could not edit this image.", "error");
    } finally {
      setIsApplyingCrop(false);
    }
  };

  const handleGenerateBlog = async () => {
    if (!mediaFile || !mediaFile.type.startsWith("image/")) {
      showToast("Please upload an image to generate a blog.", "error");
      return;
    }

    if (!generationPrompt.trim()) {
      showToast("Please describe the blog you want to generate.", "error");
      return;
    }

    if (generationPrompt.length > 2000) {
      showToast("Prompt must be 2000 characters or fewer.", "error");
      return;
    }

    const formData = new FormData();
    formData.append("image", mediaFile);
    formData.append("prompt", generationPrompt.trim());
    setIsGenerating(true);

    try {
      const response = await API.post("/blogs/generate", formData);
      setTitle(response.data.title);
      setDescription(response.data.description);
      setGeneratedDraft(response.data);
      setSaved(false);
      showToast("AI draft generated. Review and edit it before posting.");
    } catch (error) {
      console.error("AI blog generation error:", error);
      showToast(
        error.response?.data?.error || "Failed to generate blog. Please try again.",
        "error",
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePost = async () => {
    if (!title.trim()) {
      showToast("Please enter a title.", "error");
      return;
    }

    if (!editorContent) {
      showToast("Please write your blog content.", "error");
      return;
    }

    const userEmail = localStorage.getItem("userEmail");

    if (!userEmail) {
      showToast("Please login to post a blog.", "error");
      return;
    }

    try {
      const formData = new FormData();

      formData.append("title", title);
      formData.append("description", description);
      formData.append("email", userEmail);
      formData.append("content", JSON.stringify(editorContent));

      if (mediaFile) {
        formData.append("media", mediaFile);
      }

      await API.post("/blogs", formData);

      setTitle("");
      setDescription("");
      setGenerationPrompt("");
      setGeneratedDraft(null);
      setMediaFile(null);
      setMediaPreviewUrl(null);
      setIsEditingImage(false);
      setEditorContent(null);
      setEditorKey(Date.now());

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setSaved(true);

      showToast("Blog posted successfully!", "success");
    } catch (error) {
      console.error("Post error:", error);

      showToast("Failed to post blog. Please try again.", "error");
    }
  };

  return (
    <section
      className="create-blog-page editor-container"
    >
      {toast.show && (
        <div className="blog-toast-container">
          <div
            className={`blog-toast ${
              toast.type === "error" ? "blog-toast-error" : "blog-toast-success"
            }`}
          >
            <span className="blog-toast-icon">
              {toast.type === "error" ? "✕" : "✓"}
            </span>

            <span className="blog-toast-message">{toast.message}</span>

            <button
              type="button"
              className="blog-toast-close"
              onClick={() =>
                setToast({
                  show: false,
                  type: "",
                  message: "",
                })
              }
            >
              ×
            </button>
          </div>
        </div>
      )}

      <h2 className="create-blog-heading">Write and Upload Your Blog</h2>

      <label>
        Blog Title <span style={{ color: "red" }}>*</span>
      </label>

      <input
        className="create-blog-title-input"
        type="text"
        placeholder="Enter blog title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <label className="media-upload-label">Upload Image or Video</label>

      <div
        className={`media-upload-container ${
          isDragging ? "media-upload-dragging" : ""
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleFileChange}
          className="media-upload-input"
        />

        <div className="media-upload-icon">
          <span aria-hidden="true">+</span>
        </div>

        <h3>Upload your media</h3>

        <p>Drag & drop your image or video here</p>

        <span>or</span>

        <button
          type="button"
          className="media-select-button"
          onClick={(e) => {
            e.stopPropagation();
            fileInputRef.current?.click();
          }}
        >
          <i className="pi pi-folder-open"></i>
          Select File
        </button>

        <small>
          Supports JPG, PNG, GIF, MP4, WebM and other common formats
        </small>
      </div>

      {mediaPreviewUrl && mediaFile && (
        <div className="media-preview">
          <div
            className={`media-preview-stage ${
              isEditingImage ? "media-preview-stage-editing" : ""
            }`}
            style={
              isEditingImage
                ? {
                    aspectRatio: cropAspectRatio.replace(":", " / "),
                    maxWidth:
                      cropAspectRatio === "1:1"
                        ? 600
                        : cropAspectRatio === "4:3"
                          ? 800
                          : 920,
                  }
                : undefined
            }
          >
            {mediaFile.type.startsWith("image/") ? (
              <img
                src={mediaPreviewUrl}
                alt="Blog image preview"
                className={`media-preview-content ${
                  isEditingImage ? "media-preview-crop-image" : ""
                }`}
                style={
                  isEditingImage
                    ? {
                        objectPosition: `${cropPosition.x}% ${cropPosition.y}%`,
                        transform: `scale(${cropZoom})`,
                      }
                    : undefined
                }
              />
            ) : (
              <video
                controls
                src={mediaPreviewUrl}
                className="media-preview-content"
              />
            )}
          </div>

          <div className="media-preview-actions">
            {mediaFile.type.startsWith("image/") && (
              <button
                type="button"
                className="media-preview-edit-button"
                onClick={() => setIsEditingImage((editing) => !editing)}
                aria-expanded={isEditingImage}
              >
                {isEditingImage ? "Close editor" : "Edit / crop"}
              </button>
            )}
            <button
              type="button"
              className="media-preview-remove-button"
              onClick={handleRemoveMedia}
              aria-label="Remove uploaded media"
              title="Remove uploaded media"
            >
              ×
            </button>
          </div>

          {isEditingImage && (
            <div className="image-crop-controls">
              <label>
                Crop ratio
                <select
                  value={cropAspectRatio}
                  onChange={(e) => setCropAspectRatio(e.target.value)}
                >
                  <option value="1:1">Square (1:1)</option>
                  <option value="4:3">Landscape (4:3)</option>
                  <option value="16:9">Wide (16:9)</option>
                </select>
              </label>
              <label>
                Zoom: {cropZoom.toFixed(1)}×
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.1"
                  value={cropZoom}
                  onChange={(e) => setCropZoom(Number(e.target.value))}
                />
              </label>
              <label>
                Horizontal position
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={cropPosition.x}
                  onChange={(e) =>
                    setCropPosition((position) => ({
                      ...position,
                      x: Number(e.target.value),
                    }))
                  }
                />
              </label>
              <label>
                Vertical position
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={cropPosition.y}
                  onChange={(e) =>
                    setCropPosition((position) => ({
                      ...position,
                      y: Number(e.target.value),
                    }))
                  }
                />
              </label>
              <div className="image-crop-actions">
                <button
                  type="button"
                  className="image-crop-cancel"
                  onClick={() => setIsEditingImage(false)}
                  disabled={isApplyingCrop}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="image-crop-apply"
                  onClick={handleApplyImageCrop}
                  disabled={isApplyingCrop}
                >
                  {isApplyingCrop ? "Applying..." : "Apply crop"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="ai-blog-generator">
        <label htmlFor="ai-blog-prompt">Generate a blog with AI</label>
        <textarea
          id="ai-blog-prompt"
          className="create-blog-description"
          value={generationPrompt}
          onChange={(e) => setGenerationPrompt(e.target.value)}
          placeholder="Describe the tone, audience, or angle you want for your blog..."
          rows={3}
          maxLength={2000}
        />
        <button
          className="ai-blog-generate-button"
          type="button"
          onClick={handleGenerateBlog}
          disabled={isGenerating}
        >
          {isGenerating ? "Generating draft..." : "Generate title and blog"}
        </button>
        <small>
          Uses your uploaded image and prompt. The generated draft will replace
          the current title, description, and editor content.
        </small>
      </div>

      <label>Description (optional)</label>

      <textarea
        className="create-blog-description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={3}
      />

      <label>
        Blog Content <span style={{ color: "red" }}>*</span>
      </label>

      <div
        className="editor-inner"
        style={{
          border: "1px solid #ccc",
          borderRadius: 6,
          overflow: "hidden",
        }}
      >
        <LexicalComposer key={editorKey} initialConfig={editorConfig}>
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                className="editor-input"
                style={{
                  minHeight: 150,
                  outline: "none",
                }}
              />
            }
            placeholder={
              <div className="editor-placeholder">
                Start writing your blog here...
              </div>
            }
            ErrorBoundary={LexicalErrorBoundary}
          />

          <HistoryPlugin />

          <ListPlugin />

          <OnChangePlugin onChange={handleEditorChange} />

          <GeneratedContentPlugin draft={generatedDraft} />

          <ToolbarPlugin theme={theme} />
        </LexicalComposer>
      </div>

      <button
        className="create-blog-submit"
        type="button"
        onClick={handlePost}
      >
        Post Blog
      </button>

      {saved && (
        <p
          style={{
            color: "green",
            fontWeight: "bold",
          }}
        >
          Your blog was posted successfully!
        </p>
      )}
    </section>
  );
};

export default MyBlogs;
