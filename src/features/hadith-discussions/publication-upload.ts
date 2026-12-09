const mebibyte = 1024 ** 2;

export function publicationUploadError(files: readonly File[]): string | undefined {
  if (files.some(file => file.size > (file.name.toLowerCase().endsWith(".mp4") ? 200 : 20) * mebibyte)) {
    return "الحد الأقصى ٢٠ ميغابايت للمستندات و٢٠٠ ميغابايت للفيديو.";
  }

  if (files.reduce((total, file) => total + file.size, 0) > 205 * mebibyte) {
    return "حجم المرفقات يتجاوز ٢٠٥ ميغابايت في عملية حفظ واحدة. احفظ أحد المرفقين أولًا، ثم أضف الآخر من صفحة التعديل.";
  }
}
