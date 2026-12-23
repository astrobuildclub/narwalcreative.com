# Manual Narwal Creative

How to manage the site: where everything is and how to change it. The second half explains how the Studio works in general.

## Logging in

| | Address |
|---|---|
| **Studio** | `/admin` after the address of the site, for example `narwalcreative.com/admin` |

Always log in the same way you accepted the invitation (Google, GitHub or email). No access? Ask MIERAS to add you.

## Where everything is

| Section | What is in it |
|---|---|
| **Projects** | All cases. Drag them into the order you want on the site |
| **Pages** | Home, Work, Services, About and any page you add |
| **Clients**, **Services**, **Industries** | Lists you pick from in projects and blocks. Change a name here and it changes everywhere |
| **Team Members** | People you can show with a *Team Block* |
| **Careers** | Vacancies. Not shown on the site yet |
| **Site Settings** | Name, contact details, menu, footer, SEO, AI and analytics |

## Adding a project

1. Open **Projects** and create a new document.
2. **General:** title, slug, hero (title, intro and cover), client and **expertise**. Tick one or more: *Branding*, *Campaigns* or *Experiences*. They appear as tags under the project on Home and Work, and visitors filter by them on Work. The slug is the address: `/project/your-slug`.
3. **Content:** build the page with [blocks](#blocks).
4. **Footer:** info, credits, industry and services. Industry is a tag and a filter on Work; services only appear at the bottom of the project page.
5. **Meta:** the thumbnail (image or video, size and aspect ratio) and related projects. One related project appears at random as *Next Project* at the bottom of the page.
6. Check the result in **Presentation** and click **Publish**.

Changing the slug of a published project breaks existing links to it. Avoid that if you can.

## The filters on Work

Visitors filter by industry and expertise. An option without projects can't be chosen. The heading above the expertises is on the Work page itself: **Pages → Projects → Filter heading**. In the list of projects you see *No expertise yet* where it still has to be filled in.

## The homepage

Open **Pages**, then the page with page type *Homepage*. The **Homepage Settings** tab holds the carousel slides and the featured projects.

A slide is clickable once you link it to a project or page. If the intro text starts with a heading, that heading becomes the large title of the homepage.

## Blocks

Pages and projects are built from blocks. Drag a block to move it.

| Block | Use it for |
|---|---|
| **Text Block** | Running text with headings, links and lists |
| **Text Grid Block** | Short texts side by side, with or without an image |
| **Columns Block** | Other blocks next to each other |
| **Image Block** | One image |
| **Gallery Block** | Several images in a grid. Videos work too: they play silently in a loop |
| **Carousel Block** | Images you swipe through |
| **Video Block** | A video you [upload](#uploading-a-video), or one from YouTube, Vimeo or a direct link |
| **Color Block** | Content on a coloured background |
| **Testimonial Block** | A quote with name and photo |
| **Clients**, **Services** and **Team Block** | A selection from those lists |
| **Address Block** | Address, email and phone with a photo next to it. The details come from **Site Settings → Organisation** |
| **Embed Block** | A YouTube or Vimeo embed code |

**Size** sets the width: *Content* is the narrowest, then *Popout* and *Feature*; *Full Width* runs edge to edge.

## Uploading a video

1. Add a **Video Block** and keep **Video Type** on *Upload*.
2. Drag the video into the field, or click **Upload video**. Keep the page open until the upload is done.
3. The video is then processed, which can take a few minutes. Publish once it says *Ready*.

Several qualities are made of every video. Visitors automatically get the one that fits their screen and connection, so upload the best version you have. Uploading only works in the Studio on the website (`/admin`).

Do not use GIFs for animations: they are often many times larger and slow the page down. Upload the animation as a video instead, in a **Video Block** (turn **Show Controls** off) or as **Video** in a **Gallery Block**.

Is the video already used somewhere else on the site? Click **Choose existing** and pick it from the list; you can search by file name.

A still from the video is shown until it plays. To choose your own, add a **Thumbnail Image**.

*Upload (legacy)* is for older videos. They keep working; to replace one, set **Video Type** to *Upload*.

**Remove** only takes the video out of the block, it does not delete the file.

## Images and files

The **Media** tab at the top shows all images and files in the Studio. Search by name, filter by type or by whether something is in use, and add tags or folders to keep things together. In an image field you can open the same overview to pick an existing image. Videos you upload in a *Video Block* are not here: you find those with **Choose existing** in the block itself. Only a few older videos (*Upload (legacy)*) are still in Media.

**Keep files small.** The Studio checks every image and file you add:

- Over **5 MB** you see a warning. You can still publish, but a smaller file is better.
- Over **20 MB** you can't publish. Is the file already used in published content? Then you only see a warning.

Resize photos to 3200 pixels wide at most and save them as JPG. Is it a GIF? [Upload it as a video](#uploading-a-video) instead.

A file that is too large has already been uploaded when you see the message. Remove it from the field, and delete it in **Media** if you don't need it.

**Deleting in Media is permanent.** There is no trash and no version history for images and files, so nobody can bring them back. Before you delete:

- Add the filter **In use** and set it to **False**. An image that is still used in a page or project, also in a draft, can't be deleted.
- Keep a copy on your own computer if you might need it later. Restoring an older version of a page does not bring a deleted image back.

## Menu, footer and contact details

Everything is in **Site Settings**, in one place:

- **Organisation:** address, phone, email, KvK, VAT and social media. These appear in the footer and are also passed on to search engines. Empty fields are left out.
- **Navigation:** the menu items and their order.
- **Footer:** the headline, the columns and the terms and conditions as a PDF. Under **Columns** you add, remove, rename and drag columns: newsletter, address, social media, contact, or your own text with links. The newsletter always has its own row below the columns; remove it to hide the sign-up form. The details themselves come from **Organisation**; a column without details is left out. Under **Logos** you add memberships such as BNO: upload an SVG, fill in the name and optionally a link. Every logo takes the text colour of the footer, so a white or black file both work.

## Terms and conditions

1. Upload the PDF in **Site Settings → Footer → Terms & Conditions**.
2. Create a page and set **Page Type** to *Terms & Conditions*. Put the version and a short introduction in the intro column.
3. Add a **Text Block** with the full text: article headings as *H2*, clauses as a numbered list, sub-items one level deeper (Tab). Leave out the numbers themselves: 1, 1.1 and a. are added automatically.

The page offers the PDF as a download. As soon as it is published, the footer links to the page instead of the PDF.

## Newsletter

Sign-ups go straight to Mailchimp. New subscribers first get an email with a confirmation link and only join the list after clicking it. You write and send newsletters in Mailchimp.

## Statistics and ads

In **Site Settings → Analytics** you choose the service and enter the IDs.

- **Google Analytics** and **Google Ads** use cookies. The site shows a cookie banner and loads them only after consent, so your figures are lower than the real number of visitors.
- Fill in the **Google Ads ID** only if you advertise. Visitors choose about ads separately, and everyone is asked again once.
- Don't add the same Google tag in another way, or visits are counted twice.

## AI assistants

In **Site Settings → AI** you write a short introduction for AI assistants and choose whether AI models may train on the site. Changes can take up to an hour to appear.
