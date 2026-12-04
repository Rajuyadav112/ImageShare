export const SITE_URL = "https://www.getimageshare.com";
export const SITE_NAME = "ImageShare";

export type StudioToolMode = "remove-bg" | "white-bg" | "compress" | "resize";

export type SeoToolConfig = {
  slug: string;
  badge: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  heroHeadline: string;
  heroSubheadline: string;
  primaryCtaLabel: string;
  liveStudioMode?: StudioToolMode;
  comparisonTitle?: string;
  comparisonCompetitor?: string;
  comparisonRows?: [string, string, string][];
  steps: { num: string; title: string; desc: string }[];
  benefits: { title: string; desc: string }[];
  useCases: string[];
  faqs: { q: string; a: string }[];
};

export const SEO_TOOLS: SeoToolConfig[] = [
  {
    slug: "image-to-url",
    badge: "Free Image to URL Tool",
    title: "Image to URL Converter",
    metaTitle: "Free Image to URL Converter — Get Instant Direct Image Links",
    metaDescription:
      "Convert any JPG, PNG, WEBP, or GIF image into a permanent direct public URL in seconds. Free cloud image hosting with Markdown, HTML embeds, and zero watermarks.",
    keywords: [
      "image to url",
      "image to url converter",
      "convert image to link free",
      "direct image url generator",
      "upload image get link",
      "photo to url online",
    ],
    heroHeadline: "Convert Any Image to a Permanent Direct URL in Seconds",
    heroSubheadline:
      "Upload, drag & drop, or press Ctrl+V to turn your images into fast, embeddable CDN links. Works in HTML, Markdown, GitHub, blogs, and e-commerce sheets with zero watermarks.",
    primaryCtaLabel: "Upload Image & Get URL Free →",
    liveStudioMode: "compress",
    steps: [
      {
        num: "01",
        title: "Open Your Free Dashboard",
        desc: "Sign in with Email or 1-click Google Login in under 10 seconds to access your personal cloud image library.",
      },
      {
        num: "02",
        title: "Drop, Browse or Paste (Ctrl+V)",
        desc: "Upload single or multiple JPEG, PNG, WEBP, or GIF images directly to our high-speed Cloudflare R2 cloud storage.",
      },
      {
        num: "03",
        title: "Copy Direct URL, Markdown or HTML",
        desc: "Instantly copy your permanent direct image URL, public viewer page (/v/id), Markdown syntax, or HTML <img> tag.",
      },
    ],
    benefits: [
      {
        title: "Permanent Direct Links",
        desc: "Unlike temporary hosts that expire links or wrap images in ad pages, ImageShare serves raw direct image URLs.",
      },
      {
        title: "Lightning-Fast Global CDN",
        desc: "Hosted on Cloudflare R2 object storage so your embedded images load fast across India and worldwide.",
      },
      {
        title: "1-Click Embed Formats",
        desc: "Switch cleanly between Direct URL, Public Share Page, Markdown, and HTML embed codes from one preview modal.",
      },
      {
        title: "Full Control & Instant Deletion",
        desc: "Search your gallery anytime and delete any hosted image permanently in one click to stay in full control.",
      },
    ],
    useCases: [
      "Embedding product image URLs in Amazon, Flipkart, Meesho, and Shopify CSV sheets",
      "Adding screenshots to GitHub READMEs, Notion docs, and technical blogs",
      "Hosting fast assets for HTML emails, portfolios, and web prototypes",
      "Sharing clean full-resolution visuals with clients via /v/id share pages",
    ],
    faqs: [
      {
        q: "How do I convert an image to a URL for free?",
        a: "Click 'Upload Image & Get URL Free', sign in to your free ImageShare dashboard, and drop or paste your image. You immediately receive a copyable direct URL with zero watermarks.",
      },
      {
        q: "Will my direct image URL work inside HTML <img> and Markdown?",
        a: "Yes. ImageShare generates raw direct image URLs that render cleanly inside <img> tags, Markdown documents, Discord, Slack, and spreadsheet catalog uploads.",
      },
      {
        q: "Do uploaded image URLs expire?",
        a: "No. Your hosted images remain live permanently on cloud storage until you choose to delete them from your dashboard.",
      },
      {
        q: "What file formats are supported for Image to URL conversion?",
        a: "You can convert JPEG, PNG, WEBP, and GIF images up to 10 MB on the Free plan, 25 MB on Pro, and 50 MB on Business.",
      },
    ],
  },
  {
    slug: "remove-background",
    badge: "Free HD AI Background Remover",
    title: "AI Background Remover",
    metaTitle: "Free AI Background Remover Online — HD Transparent PNG (No Watermark)",
    metaDescription:
      "Remove backgrounds from photos online for free in 1 click. Get crisp HD transparent PNG cutouts with zero watermarks plus instant shareable cloud URLs.",
    keywords: [
      "free background remover",
      "remove background no watermark",
      "ai background remover online free",
      "transparent png maker",
      "remove bg hd free",
      "cutout background online",
    ],
    heroHeadline: "Remove Image Backgrounds in 1 Click — HD & Zero Watermarks",
    heroSubheadline:
      "Turn cluttered product photos, portraits, and logos into clean transparent PNG cutouts directly in your browser. Automatically saved to your cloud gallery with a live shareable URL.",
    primaryCtaLabel: "Remove Background Free →",
    liveStudioMode: "remove-bg",
    steps: [
      {
        num: "01",
        title: "Upload Your Photo",
        desc: "Drop any JPG, PNG, or WEBP photo into your ImageShare dashboard or paste directly using Ctrl+V.",
      },
      {
        num: "02",
        title: "Click Remove BG (PNG)",
        desc: "Open the 3-dot menu on your photo and click 'Remove BG (PNG)'. Fast quantized browser AI isolates your subject in seconds.",
      },
      {
        num: "03",
        title: "Download or Share Live Link",
        desc: "Your crisp transparent PNG is automatically saved to your gallery with checkerboard preview, Download button, and direct URL.",
      },
    ],
    benefits: [
      {
        title: "100% Watermark-Free HD Output",
        desc: "No low-res blurry previews or forced watermarks — export crisp transparent PNGs ready for commercial designs.",
      },
      {
        title: "Privacy-First Browser AI",
        desc: "Background removal runs securely inside your browser with zero server queues and automatic cloud saving.",
      },
      {
        title: "Instant Cloud Hosting Included",
        desc: "Every cutout immediately gets a permanent direct URL so you don't need a separate image hosting site.",
      },
      {
        title: "Switch to Pure White BG Anytime",
        desc: "Need a white e-commerce background instead of transparent? Use our 1-click 'White BG (E-Com)' option right beside it.",
      },
    ],
    useCases: [
      "Creating transparent product cutouts for banners, ads, and Instagram posts",
      "Cleaning portraits and headshots for LinkedIn profiles and resumes",
      "Removing messy backgrounds from logos and brand icons",
      "Preparing e-commerce assets for YouTube thumbnails and Canva designs",
    ],
    faqs: [
      {
        q: "Is the AI background remover really free without watermarks?",
        a: "Yes! Our Free plan includes watermark-free transparent PNG background removals, and our Pro plan (₹499/mo) unlocks unlimited HD removals with 1 GB cloud storage.",
      },
      {
        q: "Does background removal work on mobile phones?",
        a: "Yes. ImageShare uses a fast, lightweight quantized AI model and smart HD optimization so background removal works smoothly on both smartphones and laptops.",
      },
      {
        q: "What file format is saved after removing the background?",
        a: "Transparent cutouts are saved as lossless PNG files (image/png) with clean alpha transparency and checkerboard preview.",
      },
      {
        q: "Can I immediately get a link to my transparent PNG?",
        a: "Yes! As soon as background removal finishes, your transparent PNG is saved to Cloudflare R2 and receives a permanent direct URL in your gallery.",
      },
    ],
  },
  {
    slug: "white-background-maker",
    badge: "E-Commerce Product Photo Tool",
    title: "White Background Maker",
    metaTitle: "Free White Background Maker for Amazon, Flipkart & Meesho Products",
    metaDescription:
      "Make pure white (#FFFFFF) product photos for Amazon, Flipkart, Meesho, and Shopify in 1 click. Remove messy backgrounds and get direct catalog image URLs instantly.",
    keywords: [
      "white background maker",
      "amazon product photo white background",
      "meesho white background photo maker",
      "flipkart white background tool online",
      "ecommerce product photo editor free",
      "change photo background to white",
    ],
    heroHeadline: "Pure White (#FFFFFF) Product Photos for Amazon, Flipkart & Meesho",
    heroSubheadline:
      "Shoot products on your phone anywhere and convert them into marketplace-compliant studio white background photos in 1 click — complete with direct CSV image URLs.",
    primaryCtaLabel: "Make White BG Photo Free →",
    liveStudioMode: "white-bg",
    steps: [
      {
        num: "01",
        title: "Upload Your Product Photos",
        desc: "Select one or multiple phone photos of your products and upload them straight into your ImageShare dashboard.",
      },
      {
        num: "02",
        title: "Click White BG (E-Com)",
        desc: "From the 3-dot menu on any product image, click 'White BG (E-Com)'. Our AI removes the background and places your item on pure #FFFFFF white.",
      },
      {
        num: "03",
        title: "Download or Export Catalog CSV",
        desc: "Download the clean studio JPEG or click 'Export CSV' to copy all live product image URLs directly into your seller sheet.",
      },
    ],
    benefits: [
      {
        title: "Marketplace Compliant Pure #FFFFFF",
        desc: "Meets strict Amazon, Flipkart, Meesho, and Myntra main-image pure white background guidelines automatically.",
      },
      {
        title: "No Studio or Photoshop Needed",
        desc: "Save thousands on studio shoots and freelance editors — convert phone photos in seconds.",
      },
      {
        title: "Direct Catalog URLs Ready",
        desc: "Every white-background product image gets a fast direct link ready for bulk seller spreadsheet uploads.",
      },
      {
        title: "1-Click Excel / CSV Export",
        desc: "Export all your cleaned product image URLs into a single Excel-ready CSV file with one click.",
      },
    ],
    useCases: [
      "Meesho, Amazon India, and Flipkart seller catalog listings",
      "Shopify, WooCommerce, and D2C online store product cards",
      "WhatsApp Business product catalogs and wholesale price lists",
      "Footwear, apparel, electronics, jewelry, and home decor photography",
    ],
    faqs: [
      {
        q: "Does this generate exact #FFFFFF pure white backgrounds for Amazon & Flipkart?",
        a: "Yes. Our White BG (E-Com) tool removes the original background using AI and composites the product cleanly onto an exact #FFFFFF pure white canvas.",
      },
      {
        q: "Can I get direct image links for Meesho or Amazon bulk Excel sheets?",
        a: "Yes! Every processed image is automatically hosted on fast cloud storage with a direct URL, and you can export all URLs together using the 'Export CSV' button.",
      },
      {
        q: "Do I need Photoshop or design skills?",
        a: "Not at all. Everything works in 1 click directly inside your web browser on phone or laptop.",
      },
      {
        q: "Which plan is best for active e-commerce sellers?",
        a: "Start free with 100 MB storage, then upgrade to Pro (₹499/mo for 1 GB & unlimited HD removals) or Business (₹999/mo for 5 GB) as your catalog grows.",
      },
    ],
  },
  {
    slug: "bulk-image-urls-csv",
    badge: "Bulk Catalog Workflow",
    title: "Bulk Image URLs to CSV",
    metaTitle: "Bulk Image URL Generator & Excel CSV Exporter for E-Commerce",
    metaDescription:
      "Upload multiple product images at once and export all direct live image URLs into an Excel-ready CSV sheet in 1 click. Built for Meesho, Amazon, Flipkart & Shopify sellers.",
    keywords: [
      "bulk image url generator",
      "multiple image to url csv",
      "export image links to excel",
      "meesho image url generator bulk",
      "amazon bulk image hosting",
      "shopify product image url csv",
    ],
    heroHeadline: "Upload Multiple Images & Export All Direct URLs to Excel CSV",
    heroSubheadline:
      "Stop copying and pasting image links one by one. Drag & drop your entire product folder into ImageShare and download a clean Excel-ready CSV sheet with every direct URL in 1 click.",
    primaryCtaLabel: "Start Bulk Upload & CSV Export →",
    liveStudioMode: "white-bg",
    steps: [
      {
        num: "01",
        title: "Drag & Drop Multiple Photos",
        desc: "Select 10, 20, or 50 product images at once and drag them directly into your ImageShare upload zone.",
      },
      {
        num: "02",
        title: "Optional: Clean Backgrounds in 1 Click",
        desc: "Search or filter your collection and turn any product photo into a transparent PNG or pure white #FFFFFF studio image.",
      },
      {
        num: "03",
        title: "Click Export CSV",
        desc: "Download a structured CSV spreadsheet containing Image ID, Filename, Direct Image URL, Share Page URL, File Size, and Upload Date.",
      },
    ],
    benefits: [
      {
        title: "Save Hours on Catalog Uploads",
        desc: "Eliminate manual link copying when preparing bulk listing sheets for marketplaces and ERP systems.",
      },
      {
        title: "Search-Aware Filtered Exports",
        desc: "Filter your gallery by product SKU or name and export CSV URLs for just that specific collection.",
      },
      {
        title: "Zero Bandwidth Fees",
        desc: "Hosted on high-speed Cloudflare R2 cloud storage so marketplace crawlers can fetch your images reliably.",
      },
      {
        title: "Up to 5 GB High-Speed Storage",
        desc: "Scale seamlessly from Free (100 MB) to Pro (1 GB at ₹499/mo) or Business (5 GB at ₹999/mo).",
      },
    ],
    useCases: [
      "Bulk CSV product imports for Amazon Seller Central, Flipkart Seller Hub, and Meesho",
      "Shopify and WooCommerce CSV product catalog migrations",
      "Digital agencies sharing organized asset URL spreadsheets with clients",
      "Developers seeding databases and headless CMS media tables",
    ],
    faqs: [
      {
        q: "What columns are included in the exported CSV file?",
        a: "The exported CSV includes Image ID, Filename, Direct Image URL, Share Page URL, MIME Type, Size (Bytes), and Uploaded At — ready to open in Excel or Google Sheets.",
      },
      {
        q: "Can I upload multiple images at the same time?",
        a: "Yes! Our uploader supports multi-file selection and multi-file drag & drop so you can upload dozens of product photos in one go.",
      },
      {
        q: "Can marketplaces like Amazon and Shopify fetch these direct URLs?",
        a: "Yes. Every URL is a clean, public, direct HTTPS image link hosted on Cloudflare R2 with fast global delivery.",
      },
      {
        q: "How many images can I host?",
        a: "Free accounts include 100 MB storage, Pro (₹499/mo) includes 1 GB (thousands of product photos), and Business (₹999/mo) includes 5 GB.",
      },
    ],
  },
  {
    slug: "image-compressor",
    badge: "Free Browser Image Compressor",
    title: "Image Compressor & WebP Converter",
    metaTitle: "Free Online Image Compressor & WebP Converter — Reduce Size Without Quality Loss",
    metaDescription:
      "Compress JPG, PNG, and WEBP images up to 80% smaller right in your browser. Zero watermarks, instant before/after preview, and 1-click cloud hosting URLs.",
    keywords: [
      "image compressor online free",
      "compress image without losing quality",
      "jpg to webp converter online",
      "reduce photo file size kb",
      "shopify product image compressor",
      "compress png online free",
    ],
    heroHeadline: "Compress Images Up to 80% Smaller in Your Browser",
    heroSubheadline:
      "Shrink heavy product photos, screenshots, and web banners to fast-loading WebP or JPEG files in seconds — then download HD or generate a permanent CDN URL.",
    primaryCtaLabel: "Open Full Dashboard →",
    liveStudioMode: "compress",
    steps: [
      {
        num: "01",
        title: "Drop Your Photo Above",
        desc: "Select or drag any JPG, PNG, or WEBP file up to 25 MB directly into the browser studio.",
      },
      {
        num: "02",
        title: "Adjust Format & Quality",
        desc: "Pick ultra-light WebP or universal JPEG and slide the quality control while watching exact KB/MB savings.",
      },
      {
        num: "03",
        title: "Sign In Free to Download or Host",
        desc: "Sign in in 5 seconds with Google or email to download full quality or copy a permanent Cloudflare R2 direct link.",
      },
    ],
    benefits: [
      {
        title: "Faster Shopify & Website Speed",
        desc: "Smaller WebP and optimized JPEG images boost Core Web Vitals, SEO scores, and mobile checkout conversions.",
      },
      {
        title: "100% Client-Side Privacy",
        desc: "Compression runs locally in your browser using HTML5 Canvas — instant previews with zero server wait queues.",
      },
      {
        title: "Save Cloud Storage Quota",
        desc: "Fit up to 5x more product photos inside your ImageShare storage plan by compressing before hosting.",
      },
      {
        title: "1-Click Permanent CDN Link",
        desc: "Need a live URL for your compressed image? Save it directly to your ImageShare gallery in one click.",
      },
    ],
    useCases: [
      "Optimizing product images for Shopify, WooCommerce, and D2C storefronts",
      "Reducing photo size under 200 KB for government forms, resumes, and portals",
      "Converting heavy PNG screenshots into lightweight WebP for blogs and docs",
      "Speeding up email newsletters and landing page hero visuals",
    ],
    faqs: [
      {
        q: "Does compressing to WebP reduce visual quality?",
        a: "At 75–85% quality, WebP typically cuts file size by 50–80% while remaining visually crisp and sharp on both mobile and desktop screens.",
      },
      {
        q: "Are my photos uploaded to a server during compression?",
        a: "No. Preview compression happens directly inside your browser. Your image is only uploaded if you click 'Save & Get Direct URL'.",
      },
      {
        q: "Is there any watermark on compressed images?",
        a: "Never. Every downloaded and hosted image is 100% watermark-free across Free, Pro, and Business plans.",
      },
    ],
  },
  {
    slug: "image-resizer",
    badge: "E-Commerce & Social Resizer",
    title: "Marketplace Image Resizer",
    metaTitle: "Free Image Resizer for Amazon, Flipkart, Meesho & Shopify (Exact Sizes)",
    metaDescription:
      "Resize product photos to exact Amazon (2000×2000), Flipkart (1500×1500), Meesho (1000×1000), and Shopify dimensions in 1 click with optional pure white padding.",
    keywords: [
      "amazon product image resizer",
      "meesho image size converter 1000x1000",
      "flipkart image resizer online free",
      "shopify square photo maker",
      "resize image without cropping",
      "bulk ecommerce photo resizer",
    ],
    heroHeadline: "Resize Product Photos for Amazon, Flipkart, Meesho & Shopify",
    heroSubheadline:
      "Fit any rectangular phone photo into exact square marketplace dimensions with clean white padding — no awkward cropping, no Photoshop needed.",
    primaryCtaLabel: "Open Full Dashboard →",
    liveStudioMode: "resize",
    steps: [
      {
        num: "01",
        title: "Pick Your Marketplace Preset",
        desc: "Choose 1-click presets for Amazon (2000×2000), Shopify (2048×2048), Flipkart (1500×1500), Meesho (1000×1000), or custom dimensions.",
      },
      {
        num: "02",
        title: "Drop Your Product Photo",
        desc: "Our resizer centers your product cleanly inside the target canvas without stretching or cutting off edges.",
      },
      {
        num: "03",
        title: "Download or Get Direct Catalog URL",
        desc: "Sign in free to download the exact-dimension image or host it directly for your marketplace CSV feed.",
      },
    ],
    benefits: [
      {
        title: "Zero Cropping or Distortion",
        desc: "Smart aspect-ratio fitting centers your entire product cleanly with optional pure #FFFFFF white background padding.",
      },
      {
        title: "Built-In Marketplace Presets",
        desc: "Stop Googling pixel requirements — switch between Amazon, Flipkart, Meesho, Shopify, and Instagram in one click.",
      },
      {
        title: "Pair With AI White Background",
        desc: "Switch tabs right inside the studio to remove cluttered backgrounds and apply pure white #FFFFFF before resizing.",
      },
      {
        title: "Instant Cloud URL Hosting",
        desc: "Publish your resized product photo straight to Cloudflare R2 and copy the direct HTTPS URL for seller spreadsheets.",
      },
    ],
    useCases: [
      "Meeting Amazon Seller Central 2000×2000 zoom-enabled main image rules",
      "Formatting Meesho & Flipkart apparel and footwear catalogs to square ratios",
      "Creating uniform 2048×2048 Shopify collection grids that look like a studio brand",
      "Resizing visuals cleanly for Instagram 1080×1080 square posts",
    ],
    faqs: [
      {
        q: "What is the best image size for Amazon, Flipkart, and Meesho?",
        a: "Amazon recommends 2000×2000 px for hover zoom, Flipkart works great at 1500×1500 px, and Meesho accepts clean 1000×1000 px square product images.",
      },
      {
        q: "Will resizing stretch or crop my product?",
        a: "No. ImageShare preserves your original aspect ratio and fits the product inside the square canvas with clean white or transparent padding.",
      },
      {
        q: "Can I get a direct URL for the resized image?",
        a: "Yes — click 'Save & Get Direct URL' after resizing to host it permanently on Cloudflare R2.",
      },
    ],
  },
  {
    slug: "imgbb-alternative",
    badge: "ImgBB Alternative",
    title: "ImageShare vs ImgBB",
    metaTitle: "Best Free ImgBB Alternative (2026) — Ad-Free Direct Links, AI BG Remover & CSV",
    metaDescription:
      "Looking for a reliable ImgBB alternative without ads or broken Shopify/Amazon CSV links? Compare ImageShare vs ImgBB: direct Cloudflare R2 URLs, AI White BG & CSV export.",
    keywords: [
      "imgbb alternative",
      "imgbb alternative free",
      "imgbb direct link shopify error",
      "free image hosting without ads",
      "better than imgbb for ecommerce",
      "direct image url host",
    ],
    heroHeadline: "The Modern Ad-Free ImgBB Alternative Built for Sellers & Creators",
    heroSubheadline:
      "Tired of ImgBB banner ads, viewer-link errors in Shopify/Amazon CSV imports, and zero editing tools? Switch to permanent Cloudflare R2 direct URLs with built-in AI background removal.",
    primaryCtaLabel: "Switch to ImageShare Free →",
    liveStudioMode: "remove-bg",
    comparisonTitle: "ImageShare vs ImgBB — Side-by-Side Comparison",
    comparisonCompetitor: "ImgBB",
    comparisonRows: [
      ["Direct .jpg / .png CDN URLs (Shopify & Amazon CSV safe)", "Always direct Cloudflare R2", "Defaults to ibb.co viewer page"],
      ["Zero Banner Ads on Free & Paid Plans", "100% Ad-Free", "Heavy display ads on Free"],
      ["Built-in AI Background Remover (HD, No Watermark)", "Included 1-Click", "Not available"],
      ["Pure White (#FFFFFF) E-Commerce Studio", "Included 1-Click", "Not available"],
      ["1-Click Bulk Export All URLs to Excel CSV", "Built-in", "Not available"],
      ["Browser Image Compressor & Marketplace Resizer", "Included", "Not available"],
      ["Pro Plan Pricing (Ad-Free + Power Tools)", "₹499/mo ($9/mo)", "$12.99/mo (~₹1,100/mo)"],
    ],
    steps: [
      {
        num: "01",
        title: "Create Your Clean Ad-Free Workspace",
        desc: "Sign in with Google or email in 5 seconds — no pop-up ads and full control over every image you upload.",
      },
      {
        num: "02",
        title: "Upload & Clean Images in One Place",
        desc: "Drop multiple product photos, remove backgrounds, apply pure white #FFFFFF, and compress to WebP without switching sites.",
      },
      {
        num: "03",
        title: "Copy Direct CDN Links or Export CSV",
        desc: "Get raw direct URLs that Shopify, Amazon, GitHub, and browsers load reliably — or download an Excel-ready CSV sheet.",
      },
    ],
    benefits: [
      {
        title: "No More Broken Shopify / Amazon CSV Imports",
        desc: "Every ImageShare link points directly to the raw image file on Cloudflare R2 — never an HTML ad wrapper page.",
      },
      {
        title: "All-in-One Studio Saves 3 Subscriptions",
        desc: "Replace ImgBB + Remove.bg + Canva resizing with one fast workspace designed for real workflows.",
      },
      {
        title: "100% Ad-Free Experience",
        desc: "Your public share pages (/v/id) look clean and trustworthy when sent to clients, buyers, or team members.",
      },
      {
        title: "Lower Pro Pricing With More Features",
        desc: "ImageShare Pro costs ₹499/mo ($9/mo) compared to ImgBB Pro at $12.99/mo — and includes unlimited HD AI background removal.",
      },
    ],
    useCases: [
      "Shopify & Amazon sellers who faced download errors using ibb.co viewer links",
      "Developers hosting crisp screenshots for GitHub READMEs, docs, and bug reports",
      "Designers and freelancers sharing clean ad-free image previews with clients",
      "Growing brands needing organized cloud image hosting with real analytics",
    ],
    faqs: [
      {
        q: "Why do ImgBB links sometimes fail in Shopify or Amazon CSV uploads?",
        a: "ImgBB's default share URL is an HTML viewer page (ibb.co/...) rather than a raw direct file URL, and free hosts can throttle automated marketplace crawlers. ImageShare always provides direct Cloudflare R2 image file URLs.",
      },
      {
        q: "Is ImageShare free to start like ImgBB?",
        a: "Yes! Our Free plan includes 100 MB of ad-free Cloudflare R2 cloud storage, direct URLs, public share pages, and AI background removal with zero watermarks.",
      },
      {
        q: "Does ImageShare support HTML and Markdown embed codes?",
        a: "Yes. Every uploaded image includes 1-click copy tabs for Direct URL, Public Share Page, Markdown, and HTML <img> embed code.",
      },
    ],
  },
  {
    slug: "jpg-to-url",
    badge: "Free JPG to URL Converter",
    title: "JPG to URL Converter",
    metaTitle: "Free JPG to URL Converter Online — Instant Direct .jpg Image Links",
    metaDescription:
      "Convert any JPG or JPEG photo into a permanent direct HTTPS URL in seconds. Fast Cloudflare R2 hosting with HTML, Markdown embeds, and CSV export.",
    keywords: [
      "jpg to url",
      "jpeg to url converter free",
      "convert jpg to link online",
      "jpg image link generator",
      "direct jpg url free",
    ],
    heroHeadline: "Convert Any JPG Photo to a Permanent Direct URL",
    heroSubheadline:
      "Upload or compress your JPEG images and immediately generate permanent, fast-loading HTTPS direct links ready for websites, HTML emails, and marketplace spreadsheets.",
    primaryCtaLabel: "Upload JPG & Get URL Free →",
    liveStudioMode: "compress",
    steps: [
      {
        num: "01",
        title: "Drop or Upload Your JPG",
        desc: "Optimize your JPEG right in the studio above or bulk-upload dozens of JPGs in your dashboard.",
      },
      {
        num: "02",
        title: "Host on Global Cloudflare R2 CDN",
        desc: "Your file is stored securely with zero watermarks and zero forced ad redirect pages.",
      },
      {
        num: "03",
        title: "Copy Your Direct .jpg Link",
        desc: "Paste the raw URL into HTML <img> tags, Markdown, Amazon/Shopify CSVs, or share via /v/id.",
      },
    ],
    benefits: [
      {
        title: "Clean Raw .jpg URLs",
        desc: "Direct file endpoints that render cleanly in every browser, CMS, and e-commerce importer.",
      },
      {
        title: "Optional Browser Compression",
        desc: "Reduce heavy 5 MB phone JPGs to fast 250 KB files before hosting so your pages load instantly.",
      },
      {
        title: "Bulk Multi-File Upload",
        desc: "Upload an entire folder of product JPGs and export all links to CSV in one click.",
      },
      {
        title: "Permanent Until You Delete",
        desc: "No 24-hour auto-expiration — your links stay live until you delete them from your dashboard.",
      },
    ],
    useCases: [
      "Product catalog JPG links for Amazon, Flipkart, Meesho, and Shopify CSV sheets",
      "HTML email signatures, banners, and landing page embeds",
      "Sharing full-resolution event or portfolio photos via direct links",
      "Embedding photos into forums, Notion, Airtable, and Google Sheets",
    ],
    faqs: [
      {
        q: "How do I convert a JPG image to a direct URL for free?",
        a: "Drop your JPG in the studio above or open your free ImageShare dashboard to upload and immediately copy the direct HTTPS image link.",
      },
      {
        q: "Can I convert multiple JPG files to URLs at once?",
        a: "Yes. Inside your dashboard, drag & drop multiple JPG files at once and click 'Export CSV' to get every URL in one spreadsheet.",
      },
    ],
  },
  {
    slug: "png-to-url",
    badge: "Free PNG to URL Converter",
    title: "PNG to URL Converter",
    metaTitle: "Free PNG to URL Converter — Host Transparent PNGs With Direct Links",
    metaDescription:
      "Turn any PNG or transparent cutout into a permanent direct HTTPS URL. Keep full alpha transparency, zero watermarks, and fast global CDN delivery.",
    keywords: [
      "png to url",
      "transparent png hosting free",
      "convert png to link online",
      "png direct link generator",
      "host logo png url",
    ],
    heroHeadline: "Convert Transparent PNGs to Permanent Direct URLs",
    heroSubheadline:
      "Host logos, UI icons, screenshots, and transparent AI cutouts with crisp alpha transparency preserved — zero compression artifacts and zero watermarks.",
    primaryCtaLabel: "Upload PNG & Get URL Free →",
    liveStudioMode: "remove-bg",
    steps: [
      {
        num: "01",
        title: "Upload Your PNG (or Remove BG First)",
        desc: "Need a transparent PNG from a regular photo? Remove the background right above in 1 click.",
      },
      {
        num: "02",
        title: "Preserve Crisp Transparency",
        desc: "ImageShare stores your PNG cleanly without flattening alpha transparency onto a solid box.",
      },
      {
        num: "03",
        title: "Copy Direct URL, HTML, or Markdown",
        desc: "Embed your logo or cutout cleanly into GitHub READMEs, web apps, Shopify stores, or email signatures.",
      },
    ],
    benefits: [
      {
        title: "Lossless Alpha Transparency",
        desc: "Checkerboard preview lets you verify every transparent edge before sharing or embedding.",
      },
      {
        title: "Built-In Transparent PNG Maker",
        desc: "Convert any JPG into a transparent PNG right in the browser before generating its live link.",
      },
      {
        title: "Fast Edge Delivery",
        desc: "Ideal for brand logos, icons, and web assets that need sub-150ms loading globally.",
      },
      {
        title: "Developer-Friendly Embeds",
        desc: "Copy Markdown `![alt](url)` or HTML `<img src=...>` snippets in a single click.",
      },
    ],
    useCases: [
      "Hosting transparent company logos for HTML email signatures and invoices",
      "Embedding UI screenshots and architecture diagrams in GitHub READMEs",
      "Sharing transparent product cutouts with graphic designers and ad teams",
      "Serving crisp PNG icons and badges for portfolios and prototypes",
    ],
    faqs: [
      {
        q: "Does ImageShare preserve transparent backgrounds on PNG files?",
        a: "Yes! Transparent PNG files keep their full alpha channel with zero white-box flattening.",
      },
      {
        q: "Can I remove a photo's background and get a PNG URL in one step?",
        a: "Yes — use our Remove BG (PNG) studio right above, then click 'Save & Get Direct URL'.",
      },
    ],
  },
  {
    slug: "amazon-shopify-meesho-image-urls",
    badge: "E-Commerce Seller Studio",
    title: "Amazon, Shopify & Meesho Image URL Studio",
    metaTitle: "Amazon, Shopify & Meesho Product Image URLs + White BG Studio (CSV Ready)",
    metaDescription:
      "Prepare marketplace-compliant pure white (#FFFFFF) product photos, resize to exact Amazon/Flipkart/Meesho dimensions, and export bulk direct CDN URLs to Excel CSV.",
    keywords: [
      "amazon flat file image url generator",
      "shopify bulk product image urls csv",
      "meesho supplier image url link",
      "flipkart seller image hosting csv",
      "ecommerce product photo white background url",
    ],
    heroHeadline: "All-in-One Product Image Studio & CSV URL Host for Sellers",
    heroSubheadline:
      "Built specifically for Amazon, Shopify, Flipkart, and Meesho sellers: convert phone photos to pure #FFFFFF white studio shots, resize to exact rules, and export direct CSV image URLs.",
    primaryCtaLabel: "Launch Seller Dashboard Free →",
    liveStudioMode: "white-bg",
    steps: [
      {
        num: "01",
        title: "Clean Background to Pure #FFFFFF",
        desc: "Drop any raw product photo in the studio above to isolate the item onto marketplace-approved pure white.",
      },
      {
        num: "02",
        title: "Resize to Exact Marketplace Rules",
        desc: "Switch to Marketplace Resize for 1-click Amazon (2000×2000), Shopify (2048×2048), Flipkart (1500×1500), or Meesho (1000×1000).",
      },
      {
        num: "03",
        title: "Bulk Host & Export Excel CSV",
        desc: "Save your product catalog in ImageShare and click 'Export CSV' to paste direct HTTPS image links directly into Seller Central or Shopify.",
      },
    ],
    benefits: [
      {
        title: "Passes Marketplace Image Rejections",
        desc: "Exact pure white #FFFFFF background and square aspect ratios prevent Amazon and Flipkart listing suppression.",
      },
      {
        title: "Direct HTTPS URLs Crawlers Trust",
        desc: "Hosted on Cloudflare R2 so Amazon Flat Files and Shopify CSV importers fetch every product photo on the first attempt.",
      },
      {
        title: "Save Hours Every Catalog Launch",
        desc: "Stop bouncing between Remove.bg, Photoshop, and slow ad-filled image hosts.",
      },
      {
        title: "Affordable INR & USD Plans",
        desc: "Start free (100 MB), upgrade to Pro (₹499/mo or $9/mo for 1 GB & unlimited HD removals) or Business (₹999/mo or $19/mo for 5 GB).",
      },
    ],
    useCases: [
      "Amazon Seller Central bulk inventory flat-file CSV image columns",
      "Shopify CSV product import (`Image Src` direct URLs)",
      "Meesho & Flipkart supplier catalog onboarding with pure white main images",
      "WooCommerce & WhatsApp Business product catalogs",
    ],
    faqs: [
      {
        q: "Do these URLs work in Amazon flat files and Shopify CSV imports?",
        a: "Yes. Every URL is a raw direct HTTPS Cloudflare R2 image link with zero redirect wrappers, so marketplace servers fetch them reliably.",
      },
      {
        q: "How many product photos fit in the Pro (1 GB) and Business (5 GB) plans?",
        a: "At an average optimized size of 300–500 KB per product photo, Pro (1 GB) comfortably hosts 2,000+ product photos and Business (5 GB) hosts 10,000+ photos.",
      },
    ],
  },
];

export function getSeoToolBySlug(slug: string): SeoToolConfig | undefined {
  return SEO_TOOLS.find((t) => t.slug === slug);
}
