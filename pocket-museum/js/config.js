// js/config.js
const SUPABASE_URL = 'https://owbuaikqalymbumevylw.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ISllcxCN16tNlkN1rkh1Pw_-yVOCFdy';

// Inisialisasi client Supabase (menggunakan library CDN yang sudah dimuat di HTML)
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
