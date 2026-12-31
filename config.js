/* Where the site keeps visits and enquiries. Both values are made to be public; the database decides who may read.
   Fill them in from Supabase > Connect. Never put a secret key (sb_secret_...) here. While empty, nothing is collected. */
window.LEAVES = { url: '', key: '' };
