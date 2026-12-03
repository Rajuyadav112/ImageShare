export const SITE_URL = "https://www.getimageshare.com";
export const SITE_NAME = "ImageShare";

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
        a: "You can convert JPEG, PNG, WEBP, and GIF images up to 10 MB on the Free plan, 50 MB on Pro, and 100 MB on Business.",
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
        a: "Yes! Our Free plan includes watermark-free transparent PNG background removals, and our Pro plan (₹499/mo) unlocks unlimited HD removals with 10 GB cloud storage.",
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
        a: "Start free with 100 MB storage, then upgrade to Pro (₹499/mo for 10 GB & unlimited HD removals) or Business (₹999/mo for 100 GB) as your catalog grows.",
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
        title: "Up to 100 GB Storage Available",
        desc: "Scale seamlessly from Free (100 MB) to Pro (10 GB at ₹499/mo) or Business (100 GB at ₹999/mo).",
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
        a: "Free accounts include 100 MB storage, Pro (₹499/mo) includes 10 GB (thousands of product photos), and Business (₹999/mo) includes 100 GB.",
      },
    ],
  },
];

export function getSeoToolBySlug(slug: string): SeoToolConfig | undefined {
  return SEO_TOOLS.find((t) => t.slug === slug);
}
