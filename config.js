/* ============================================================
   حساب العمارة — ملف الإعدادات الوحيد
   ============================================================
   ده الملف الوحيد اللي بيتعدل بعد التجهيز.
   لو سبت SUPABASE_URL فاضي، البرنامج بيفتح بوضع تجريبي
   (بيانات وهمية على الجهاز) عشان تشوف الشكل من غير أي حساب.
   ============================================================ */
window.HESAB_CONFIG = {
  /* 1) من Supabase: Settings ← API Keys ← Project URL
     شكله زي: https://abcdefghijklm.supabase.co
     حطّه بين العلامتين التنصيص اللي تحت، من غير مسافات. */
  SUPABASE_URL: 'https://rilqjpkbvfxcwjsxvygf.supabase.co',

  /* 2) نفس الصفحة: مفتاح anon public (بيبدأ بـ eyJ)
     لو ملقيتش anon، خد المفتاح اللي اسمه publishable (بيبدأ بـ sb_publishable_).
     المفتاح ده عام وآمن إنه يبقى في الموقع. الحماية الحقيقية في قاعدة البيانات. */
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJpbHFqcGtidmZ4Y3dqc3h2eWdmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2NDU2NTEsImV4cCI6MjExMjIyMTY1MX0.BNpqWABuQEcA488-ScncUQvFBFVlftph8gIOFRnYT98',

  /* 3) مفتاح إشعارات الموبايل (اختياري — من غير مشكلة لو فاضي،
     بس ساعتها مفيش إشعار بره البرنامج) */
  VAPID_PUBLIC_KEY: '',

  /* 4) رابط دالة الإرسال بعد ما ترفعها (اختياري) */
  PUSH_FUNCTION_URL: '',

  /* اسم العمارة — بيظهر قبل الدخول بس */
  APP_NAME: 'حساب العمارة'
};
