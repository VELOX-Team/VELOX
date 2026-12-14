import { createClient } from '@supabase/supabase-js';

/* The publishable key is public by design; RLS is the real security boundary. */
export const SUPABASE_URL = 'https://mxfspihhillnytdnnnyg.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_gT5gJQWf747KVy4cCuewhw_pC85jZT0';
export const BUCKET = 'car-images';

let client = null;
try {
  client = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
} catch (e) {
  client = null;
}

export const SB = client;

export const OFF = 'اتصال به سرور برقرار نیست؛ اینترنت را بررسی کنید.';

export const mapErr = (m) => {
  m = (m || '').toLowerCase();
  return m.includes('invalid login')
    ? 'ایمیل یا رمز عبور درست نیست.'
    : m.includes('not confirmed')
      ? 'ایمیل شما هنوز تأیید نشده است؛ لینک ارسال‌شده را بزنید.'
      : m.includes('rate limit') || m.includes('too many')
        ? 'تعداد تلاش زیاد بود؛ کمی بعد دوباره امتحان کنید.'
        : m.includes('password')
          ? 'رمز عبور پذیرفته نشد؛ رمز قوی‌تری انتخاب کنید.'
          : m.includes('fetch') || m.includes('network')
            ? OFF
            : 'خطایی رخ داد؛ دوباره تلاش کنید.';
};

/* Persian error mapping for admin/database operations. */
export const adminErr = (error) => {
  if (!error) return '';
  const code = error.code || '';
  const msg = (error.message || '').toLowerCase();
  if (code === '23505') return 'شناسه‌ی خودرو تکراری است؛ شناسه‌ی دیگری انتخاب کنید.';
  if (
    code === '42501' ||
    code === 'PGRST116' ||
    msg.includes('row-level security') ||
    msg.includes('permission denied') ||
    msg.includes('not allowed')
  )
    return 'اجازه‌ی این کار را ندارید.';
  if (msg.includes('payload too large') || msg.includes('too large') || msg.includes('413'))
    return 'حجم فایل بیشتر از ۳ مگابایت است.';
  if (msg.includes('mime') || msg.includes('content type'))
    return 'فرمت فایل مجاز نیست؛ فقط JPG، PNG یا WebP.';
  if (msg.includes('failed to fetch') || msg.includes('network') || msg.includes('fetch'))
    return OFF;
  if (code === '23503' || msg.includes('foreign key'))
    return 'این خودرو در علاقه‌مندی‌های کاربران ثبت شده؛ به‌جای حذف، آن را از انتشار خارج کنید.';
  return 'خطایی رخ داد؛ دوباره تلاش کنید.';
};
