export function getCropFrameSize(canvasSize, cropSizePercent) {
  const clampedPercent = Math.min(100, Math.max(40, cropSizePercent));
  return (canvasSize * clampedPercent) / 100;
}

export function getCropTransform(imageWidth, imageHeight, size, zoom, rotation, cropX, cropY, frameRatio = 1) {
  return getCropFrameTransform(imageWidth, imageHeight, size, zoom, rotation, cropX, cropY, frameRatio);
}

function getCropFrameTransform(imageWidth, imageHeight, size, zoom, rotation, cropX, cropY, frameRatio) {
  const radians = (rotation * Math.PI) / 180;
  const rotatedWidth = Math.abs(imageWidth * Math.cos(radians)) + Math.abs(imageHeight * Math.sin(radians));
  const rotatedHeight = Math.abs(imageWidth * Math.sin(radians)) + Math.abs(imageHeight * Math.cos(radians));
  const referenceSize = size / frameRatio;
  const scale = Math.max(referenceSize / rotatedWidth, referenceSize / rotatedHeight) * (zoom / 100);
  const horizontalRange = Math.max(0, (rotatedWidth * scale - size) / 2);
  const verticalRange = Math.max(0, (rotatedHeight * scale - size) / 2);

  return {
    radians,
    scale,
    horizontalRange,
    verticalRange,
    offsetX: ((cropX - 50) / 50) * horizontalRange,
    offsetY: ((cropY - 50) / 50) * verticalRange,
  };
}

export function getCropPreviewTransform(imageWidth, imageHeight, size, zoom, rotation, cropX, cropY, frameRatio) {
  const transform = getCropFrameTransform(imageWidth, imageHeight, size, zoom, rotation, cropX, cropY, 1);
  const radians = transform.radians;
  const rotatedWidth = Math.abs(imageWidth * Math.cos(radians)) + Math.abs(imageHeight * Math.sin(radians));
  const rotatedHeight = Math.abs(imageWidth * Math.sin(radians)) + Math.abs(imageHeight * Math.cos(radians));
  const frameSize = size * frameRatio;
  const horizontalRange = Math.max(0, (rotatedWidth * transform.scale - frameSize) / 2);
  const verticalRange = Math.max(0, (rotatedHeight * transform.scale - frameSize) / 2);

  return {
    ...transform,
    horizontalRange,
    verticalRange,
    offsetX: ((cropX - 50) / 50) * horizontalRange,
    offsetY: ((cropY - 50) / 50) * verticalRange,
  };
}

export function getCropPositionAfterDrag(position, delta, range) {
  if (range === 0) return position;
  return Math.round(Math.min(100, Math.max(0, position + (delta / (range * 2)) * 100)));
}

export function drawCropImage(context, image, size, zoom, rotation, cropX, cropY, frameRatio = 1) {
  const transform = getCropFrameTransform(image.naturalWidth, image.naturalHeight, size, zoom, rotation, cropX, cropY, frameRatio);

  context.clearRect(0, 0, size, size);
  context.save();
  context.translate(size / 2 + transform.offsetX, size / 2 + transform.offsetY);
  context.rotate(transform.radians);
  context.scale(transform.scale, transform.scale);
  context.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
  context.restore();

  return transform;
}

export function drawCropPreview(context, image, canvasSize, cropSizePercent, zoom, rotation, cropX, cropY) {
  const transform = drawCropImage(context, image, canvasSize, zoom, rotation, cropX, cropY);
  const frameSize = getCropFrameSize(canvasSize, cropSizePercent);
  const inset = (canvasSize - frameSize) / 2;

  context.save();
  context.fillStyle = "rgba(15, 23, 42, 0.48)";
  context.fillRect(0, 0, canvasSize, inset);
  context.fillRect(0, inset + frameSize, canvasSize, inset);
  context.fillRect(0, inset, inset, frameSize);
  context.fillRect(inset + frameSize, inset, inset, frameSize);
  context.strokeStyle = "#ffffff";
  context.lineWidth = Math.max(1, canvasSize / 160);
  context.strokeRect(inset, inset, frameSize, frameSize);
  context.restore();

  return { ...transform, frameSize };
}
