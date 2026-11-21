const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const url = "https://ly.opensooq.com/ar/search/287322872";
const res = await fetch(url, {
  headers: { "user-agent": UA, "accept-language": "ar" },
  redirect: "follow",
});
console.log("status:", res.status);
const html = await res.text();
console.log("len:", html.length);
const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
console.log("title:", title?.slice(0, 80));
console.log("has 404 text:", html.includes("الصفحة غير موجودة"));
// Where does the text appear? (script vs body)
const bodyOnly = html.replace(/<script[\s\S]*?<\/script>/g, "");
console.log("has 404 text in body (no scripts):", bodyOnly.includes("الصفحة غير موجودة"));
const idx = bodyOnly.indexOf("الصفحة غير موجودة");
if (idx > 0) console.log("context:", bodyOnly.slice(Math.max(0, idx - 120), idx + 120).replace(/\s+/g, " "));
