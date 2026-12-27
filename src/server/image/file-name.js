const IMAGE_EXT = /\.(?:jpe?g|png|gif|webp|bmp|avif|jxl)$/i;

export function isImageFileName(name) {
  return IMAGE_EXT.test(name);
}
