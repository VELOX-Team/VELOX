/* Browser-side image resizing (canvas) before uploading to Supabase Storage. */
export function resizeImage(file, maxWidth) {
  return new Promise((resolve) => {
    if (!file || !/^image\//.test(file.type || '')) {
      resolve(null);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const k = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * k));
        canvas.height = Math.max(1, Math.round(img.height * k));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.86);
      } catch (e) {
        URL.revokeObjectURL(url);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

export function storagePath(carId, kind) {
  const rand = Math.random().toString(36).slice(2, 8);
  return kind === 'frames'
    ? `${carId}/frames/${Date.now()}-${rand}.jpg`
    : `${carId}/${Date.now()}-${rand}.jpg`;
}
