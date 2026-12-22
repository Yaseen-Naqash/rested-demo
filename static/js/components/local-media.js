export function attachLocalMedia(input, output) {
  let url;
  input.addEventListener('change',()=>{
    if (url) URL.revokeObjectURL(url);
    output.replaceChildren();
    const file = input.files[0];
    if (!file) return;
    if (file.size>30*1024*1024 || !/^(image|audio|video)\//.test(file.type)) {
      output.textContent = 'برای پیش‌نمایش یه فایل نمونه تا ۳۰ مگابایت انتخاب کن.';
      input.value = '';
      return;
    }
    const kind = file.type.split('/')[0];
    const media = document.createElement(kind==='image' ? 'img' : kind);
    media.alt = 'پیش‌نمایش رسانهٔ نمونه';
    media.controls = true;
    media.preload = 'metadata';
    media.playsInline = true;
    media.addEventListener('error',()=>{ output.textContent = 'این مرورگر نمی‌تونه این فایل رو برای پیش‌نمایش باز کنه.'; },{once:true});
    url = URL.createObjectURL(file);
    media.src = url;
    output.append(media);
  });
}

