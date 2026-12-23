
import React, { useEffect, useRef, useState } from "react";
import Cropper from "react-cropper";
import "cropperjs/dist/cropper.css";
import "./ImageCropModal.css";

function ImageCropModal({
    file,
    image,
    title = "Edit Image",
    onCancel,
    onApply,
    onUseOriginal,
}) {
    const cropperRef = useRef(null);

    const [imageUrl, setImageUrl] = useState("");
    const [processing, setProcessing] = useState(false);
    const [imageReady, setImageReady] = useState(false);

    // Create and manage image URL
    useEffect(() => {
        setImageReady(false);

        if (image) {
            setImageUrl(image);
            return;
        }

        if (!file) {
            setImageUrl("");
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        setImageUrl(objectUrl);

        return () => {
            URL.revokeObjectURL(objectUrl);
        };
    }, [file, image]);

    // Get Cropper instance
    const getCropper = () => {
        return cropperRef.current?.cropper || null;
    };

    // Apply crop
    const handleApplyCrop = async () => {
        try {
            setProcessing(true);

            const cropperInstance = getCropper();

            if (!cropperInstance) {
                throw new Error("Cropper instance not available.");
            }

            const canvas = cropperInstance.getCroppedCanvas({
                imageSmoothingEnabled: true,
                imageSmoothingQuality: "high",
                maxWidth: 4096,
                maxHeight: 4096,
            });

            if (!canvas || !canvas.width || !canvas.height) {
                throw new Error("Invalid crop canvas.");
            }

            const mimeType =
                file?.type === "image/png"
                    ? "image/png"
                    : "image/jpeg";

            const blob = await new Promise((resolve, reject) => {
                canvas.toBlob(
                    (result) => {
                        if (result) {
                            resolve(result);
                        } else {
                            reject(new Error("Canvas conversion failed."));
                        }
                    },
                    mimeType,
                    0.95
                );
            });

            const extension =
                mimeType === "image/png" ? "png" : "jpg";

            const croppedFile = new File(
                [blob],
                `cropped_${Date.now()}.${extension}`,
                {
                    type: mimeType,
                    lastModified: Date.now(),
                }
            );

            onApply(croppedFile);

        } catch (error) {
            console.error("CROP ERROR:", error);
            alert(`Crop failed: ${error.message}`);
        } finally {
            setProcessing(false);
        }
    };

    // Use original image
    const handleUseOriginal = () => {
        if (!file) {
            alert("Original image file is unavailable.");
            return;
        }

        onUseOriginal(file);
    };

    // Zoom controls
    const handleZoomIn = () => {
        getCropper()?.zoom(0.1);
    };

    const handleZoomOut = () => {
        getCropper()?.zoom(-0.1);
    };

    // Reset
    const handleReset = () => {
        getCropper()?.reset();
    };

    // Rotate
    const handleRotate = () => {
        getCropper()?.rotate(90);
    };

    if (!file && !image) return null;

    return (
        <div className="image-crop-overlay">
            <div className="image-crop-modal">

                {/* Header */}
                <div className="image-crop-header">
                    <div>
                        <h4>{title}</h4>
                        <p>
                            Resize the crop area and adjust your image.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="image-crop-close"
                        onClick={onCancel}
                        disabled={processing}
                    >
                        &times;
                    </button>
                </div>

                {/* Crop Editor */}
                <div className="image-crop-body">

                    <div className="cropper-workspace">
                        {imageUrl && (
                            <Cropper
                                key={imageUrl}
                                ref={cropperRef}
                                src={imageUrl}
                                style={{
                                    height: "100%",
                                    width: "100%",
                                }}
                                ready={() => {
                                    setImageReady(true);
                                }}
                                viewMode={0}
                                dragMode="crop"
                                autoCropArea={0.8}
                                responsive={true}
                                restore={false}
                                background={false}
                                guides={true}
                                center={true}
                                highlight={true}
                                movable={true}
                                zoomable={true}
                                zoomOnWheel={true}
                                zoomOnTouch={true}
                                cropBoxMovable={true}
                                cropBoxResizable={true}
                                toggleDragModeOnDblclick={false}
                                checkOrientation={true}
                            />
                        )}
                    </div>

                    {/* Toolbar */}
                    <div className="crop-toolbar">

                        <div className="crop-toolbar-group">
                            <span>Zoom</span>

                            <button
                                type="button"
                                onClick={handleZoomOut}
                                disabled={!imageReady}
                                title="Zoom out"
                            >
                                −
                            </button>

                            <button
                                type="button"
                                onClick={handleZoomIn}
                                disabled={!imageReady}
                                title="Zoom in"
                            >
                                +
                            </button>
                        </div>

                        <div className="crop-toolbar-group">
                            <button
                                type="button"
                                onClick={handleRotate}
                                disabled={!imageReady}
                            >
                                Rotate 90°
                            </button>

                            <button
                                type="button"
                                onClick={handleReset}
                                disabled={!imageReady}
                            >
                                Reset
                            </button>
                        </div>

                    </div>

                    <p className="crop-instruction">
                        Drag the image to move it. Drag crop box
                        edges or corners to resize. Use mouse wheel
                        to zoom.
                    </p>

                </div>

                {/* Footer */}
                <div className="image-crop-footer">

                    <button
                        type="button"
                        className="crop-cancel-btn"
                        onClick={onCancel}
                        disabled={processing}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="crop-original-btn"
                        onClick={handleUseOriginal}
                        disabled={processing || !file}
                    >
                        Use Original
                    </button>

                    <button
                        type="button"
                        className="crop-apply-btn"
                        onClick={handleApplyCrop}
                        disabled={processing || !imageReady}
                    >
                        {processing ? "Processing..." : "Apply Crop"}
                    </button>

                </div>

            </div>
        </div>
    );
}

export default ImageCropModal;
