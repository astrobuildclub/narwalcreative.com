// Types worden gebruikt in de query definities maar niet direct geïmporteerd

// Homepage query - zoek specifiek naar pageType "homepage"
export const HOME_QUERY = `*[_type == "page" && pageType == "homepage"][0] {
  _id,
  "workSlug": *[_type == "page" && pageType == "work"][0].slug.current,
  _type,
  title,
  pageType,
  intro,
  statement,
  introCols[] {
    _key,
    _type,
    content[]{
      ...,
      markDefs[]{
        ...,
        link{
          ...,
          internalLink->{
            _type,
            pageType,
            "slug": slug.current
          }
        }
      }
    }
  },
  slides[] {
    _key,
    _type,
    title,
    subtitle,
    image {
      ...,
      asset->,
      crop,
      hotspot
    },
    videoUrl,
    link {
      linkType,
      url,
      internalLink-> {
        _type,
        "slug": slug.current
      }
    }
  },
  featuredProjects[]-> {
    _id,
    expertise,
    _type,
    title,
    "slug": slug.current,
    subtitle,
    client-> {
      _id,
      title
    },
    "industry": industry-> {
      _id,
      title,
      "slug": slug.current
    },
    services[]-> {
      _id,
      title,
      "slug": slug.current
    },
    thumbnail {
      image {
        ...,
        asset->,
        crop,
        hotspot
      },
      size,
      alt,
      useVideo,
      video,
      aspectRatio
    }
  },
  seo {
    _type,
    title,
    description,
    keywords,
    canonicalUrl,
    metaImage {
      ...,
      asset->,
      crop,
      hotspot
    },
    openGraph {
      _type,
      title,
      description,
      siteName,
      type,
      imageType,
      image {
        ...,
        asset->,
        crop,
        hotspot,
        alt
      },
      imageUrl
    },
    twitter {
      _type,
      card,
      site,
      title,
      description,
      imageType,
      image {
        ...,
        asset->,
        crop,
        hotspot,
        alt
      },
      imageUrl
    },
    robots {
      noIndex,
      noFollow
    }
  }
}`;

// Fallback query voor als pageType niet is ingesteld
export const HOME_FALLBACK_QUERY = `*[_type == "page" && title == "Homepage"][0] {
  _id,
  "workSlug": *[_type == "page" && pageType == "work"][0].slug.current,
  _type,
  title,
  pageType,
  intro,
  statement,
  introCols[] {
    _key,
    _type,
    content[]{
      ...,
      markDefs[]{
        ...,
        link{
          ...,
          internalLink->{
            _type,
            pageType,
            "slug": slug.current
          }
        }
      }
    }
  },
  slides[] {
    _key,
    _type,
    title,
    subtitle,
    image {
      ...,
      asset->,
      crop,
      hotspot
    },
    videoUrl,
    link {
      linkType,
      url,
      internalLink-> {
        _type,
        "slug": slug.current
      }
    }
  },
  featuredProjects[]-> {
    _id,
    expertise,
    _type,
    title,
    "slug": slug.current,
    subtitle,
    client-> {
      _id,
      title
    },
    "industry": industry-> {
      _id,
      title,
      "slug": slug.current
    },
    services[]-> {
      _id,
      title,
      "slug": slug.current
    },
    thumbnail {
      image {
        ...,
        asset->,
        crop,
        hotspot
      },
      size,
      alt,
      useVideo,
      video,
      aspectRatio
    }
  },
  seo {
    _type,
    title,
    description,
    keywords,
    canonicalUrl,
    metaImage {
      ...,
      asset->,
      crop,
      hotspot
    },
    openGraph {
      _type,
      title,
      description,
      siteName,
      type,
      imageType,
      image {
        ...,
        asset->,
        crop,
        hotspot,
        alt
      },
      imageUrl
    },
    twitter {
      _type,
      card,
      site,
      title,
      description,
      imageType,
      image {
        ...,
        asset->,
        crop,
        hotspot,
        alt
      },
      imageUrl
    },
    robots {
      noIndex,
      noFollow
    }
  }
}`;

// All projects query - sorted by manual order (orderRank)
export const ALL_PROJECTS_QUERY = `*[_type == "work"] | order(orderRank) {
  _id,
  expertise,
  _type,
  title,
  "slug": slug.current,
  subtitle,
  thumbnail {
    image {
      ...,
      asset->,
      crop,
      hotspot
    },
    size,
    useVideo,
    video,
    aspectRatio
  },
  "client": client-> {
    _id,
    title
  },
  "industry": industry-> {
    _id,
    title,
    "slug": slug.current
  },
  "services": services[]-> {
    _id,
    title,
    "slug": slug.current
  }
}`;

// Project by slug query
export const PROJECT_BY_SLUG_QUERY = `*[_type == "work" && slug.current == $slug][0] {
  _id,
  _type,
  title,
  "slug": slug.current,
  subtitle,
  intro,
  hero {
    title,
    subtitle,
    intro,
    coverMedia {
      ...,
      asset->,
      crop,
      hotspot
    },
    color
  },
  thumbnail {
    image {
      ...,
      asset->,
      crop,
      hotspot
    },
    size,
    alt,
    useVideo,
    video,
    aspectRatio
  },
  vimeoUrl,
  "client": client-> {
    _id,
    title
  },
  "industry": industry-> {
    _id,
    title,
    "slug": slug.current
  },
  "services": services[]-> {
    _id,
    title,
    "slug": slug.current
  },
  info,
  credits,
  "relatedProjects": relatedProjects[]-> {
    _id,
    _type,
    title,
    "slug": slug.current,
    hero {
      intro
    },
    thumbnail {
      image {
        ...,
        asset->,
        crop,
        hotspot
      },
      size,
      alt,
      useVideo,
      video,
      aspectRatio
    },
    "client": client-> {
      _id,
      title
    },
    "industry": industry-> {
      _id,
      title,
      "slug": slug.current
    },
    "services": services[]-> {
      _id,
      title,
      "slug": slug.current
    }
  },
  content[] {
    _type,
    _key,
    ...,
    image {
      ...,
      asset->,
      crop,
      hotspot
    },
    images[] {
      ...,
      asset->,
      crop,
      hotspot
    },
    items[] {
      _key,
      title,
      text
    },
    media {
      image {
        ...,
        asset->,
        crop,
        hotspot
      },
      imgposition
    },
    gallery[] {
      ...,
      asset->,
      crop,
      hotspot
    },
    quote,
    name,
    role,
    photo {
      ...,
      asset->,
      crop,
      hotspot
    },
    layout,
    columns,
    showCaptions,
    showTitle,
    showTitle,
    size,
    slidesPerView,
    slidesPerViewAuto,
    "members": members[]-> {
      _id,
      title,
      featuredImage {
        ...,
        asset->,
        crop,
        hotspot
      },
      roles[] {
        name,
        description
      }
    },
    "team": team[]-> {
      _id,
      title,
      roles,
      featuredImage {
        ...,
        asset->
      }
    },
    "services": services[]-> {
      _id,
      title,
      content
    },
    "clients": clients[]-> {
      _id,
      title,
      logo {
        ...,
        asset->,
        crop,
        hotspot
      }
    }
  },
  seo {
    _type,
    title,
    description,
    keywords,
    canonicalUrl,
    metaImage {
      ...,
      asset->,
      crop,
      hotspot
    },
    openGraph {
      _type,
      title,
      description,
      siteName,
      type,
      imageType,
      image {
        ...,
        asset->,
        crop,
        hotspot,
        alt
      },
      imageUrl
    },
    twitter {
      _type,
      card,
      site,
      title,
      description,
      imageType,
      image {
        ...,
        asset->,
        crop,
        hotspot,
        alt
      },
      imageUrl
    },
    robots {
      noIndex,
      noFollow
    }
  }
}`;

// Page by slug query
export const PAGE_BY_SLUG_QUERY = `*[_type == "page" && slug.current == $slug][0] {
  _id,
  expertiseHeading,
  _type,
  title,
  "slug": slug.current,
  pageType,
  pageType == "terms" => {
    "termsPdf": *[_type == "siteSettings"][0].footer.termsAndConditions.asset-> { url, size }
  },
  hero {
    title,
    col1,
    col2
  },
  introCols[] {
    _key,
    content[]{
      ...,
      markDefs[]{
        ...,
        link{
          ...,
          internalLink->{
            _type,
            pageType,
            "slug": slug.current
          }
        }
      }
    }
  },
  content[] {
    _type,
    _key,
    ...,
    image {
      ...,
      asset->,
      crop,
      hotspot
    },
    images[] {
      ...,
      asset->,
      crop,
      hotspot
    },
    items[] {
      _key,
      title,
      text
    },
    media {
      image {
        ...,
        asset->,
        crop,
        hotspot
      },
      imgposition
    },
    gallery[] {
      ...,
      asset->,
      crop,
      hotspot
    },
    quote,
    name,
    role,
    photo {
      ...,
      asset->,
      crop,
      hotspot
    },
    layout,
    columns,
    showCaptions,
    showTitle,
    showTitle,
    size,
    slidesPerView,
    slidesPerViewAuto,
    "members": members[]-> {
      _id,
      title,
      featuredImage {
        ...,
        asset->,
        crop,
        hotspot
      },
      roles[] {
        name,
        description
      }
    },
    "team": team[]-> {
      _id,
      title,
      roles,
      featuredImage {
        ...,
        asset->
      }
    },
    "services": services[]-> {
      _id,
      title,
      content
    },
    _type == "addressBlock" => {
      "organisation": *[_type == "siteSettings"][0] {
        "name": title,
        ...organisation { street, postalCode, city, country, phone, email }
      }
    },
    "clients": clients[]-> {
      _id,
      title,
      logo {
        ...,
        asset->,
        crop,
        hotspot
      }
    }
  },
  seo {
    _type,
    title,
    description,
    keywords,
    canonicalUrl,
    metaImage {
      ...,
      asset->,
      crop,
      hotspot
    },
    openGraph {
      _type,
      title,
      description,
      siteName,
      type,
      imageType,
      image {
        ...,
        asset->,
        crop,
        hotspot,
        alt
      },
      imageUrl
    },
    twitter {
      _type,
      card,
      site,
      title,
      description,
      imageType,
      image {
        ...,
        asset->,
        crop,
        hotspot,
        alt
      },
      imageUrl
    },
    robots {
      noIndex,
      noFollow
    }
  }
}`;

// Site settings query
export const SITE_SETTINGS_QUERY = `*[_type == "siteSettings"][0] {
  _id,
  analytics,
  _type,
  title,
  description,
  logo {
    ...,
    asset->
  },
  navigation {
    menuItems[] {
      label,
      link {
        linkType,
        url,
        internalLink-> {
          _type,
          "slug": slug.current,
          pageType
        }
      },
      order
    }
  },
  organisation {
    street,
    postalCode,
    city,
    country,
    phone,
    email,
    kvk,
    vat,
    socials[] { _key, label, url }
  },
  footer {
    headline,
    columns[] {
      _key,
      _type,
      title,
      text[] {
        ...,
        markDefs[] {
          ...,
          link {
            ...,
            internalLink-> {
              _type,
              pageType,
              "slug": slug.current
            }
          }
        }
      }
    },
    logos[] {
      _key,
      name,
      url,
      "src": image.asset->url,
      "ratio": image.asset->metadata.dimensions.aspectRatio
    },
    "termsPage": *[_type == "page" && pageType == "terms" && defined(slug.current)][0] {
      _type,
      pageType,
      "slug": slug.current
    },
    termsAndConditions {
      asset-> {
        _id,
        url,
        originalFilename
      }
    }
  },
  twitterSite,
  llmsIntro,
  allowAiTraining,
  defaultSeo {
    _type,
    title,
    description,
    keywords,
    canonicalUrl,
    metaImage {
      ...,
      asset->,
      crop,
      hotspot
    },
    openGraph {
      _type,
      title,
      description,
      siteName,
      type,
      imageType,
      image {
        ...,
        asset->,
        crop,
        hotspot,
        alt
      },
      imageUrl
    },
    twitter {
      _type,
      card,
      site,
      title,
      description,
      imageType,
      image {
        ...,
        asset->,
        crop,
        hotspot,
        alt
      },
      imageUrl
    },
    robots {
      noIndex,
      noFollow
    }
  }
}`;

// Debug query to see all pages
export const DEBUG_PAGES_QUERY = `*[_type == "page"] {
  _id,
  _type,
  title,
  "slug": slug.current,
  pageType
}`;

// All slugs query for static paths
export const ALL_SLUGS_QUERY = `{
  "pages": *[_type == "page" && defined(slug.current)].slug.current,
  "projects": *[_type == "work" && defined(slug.current)].slug.current,
  "homepage": *[_type == "page" && pageType == "homepage"][0].slug.current
}`;

// Alle URL's voor /sitemap.xml. sanity-plugin-seofields bewaart noindex in
// seo.robots.noIndex. Nieuw documenttype met een eigen URL? Hier toevoegen, en in
// LLMS_QUERY en resolveHref().
export const SITEMAP_QUERY = `*[
  _type in ["page", "work"] && defined(slug.current) && seo.robots.noIndex != true
] | order(_type asc, slug.current asc) {
  _type,
  "slug": slug.current,
  pageType,
  _updatedAt
}`;

// Index voor /llms.txt
export const LLMS_QUERY = `{
  "pages": *[
    _type == "page" && defined(slug.current) && seo.robots.noIndex != true
  ] | order(title asc) {
    _type,
    title,
    "slug": slug.current,
    pageType,
    "description": coalesce(seo.description, pt::text(introCols[0].content))
  },
  "projects": *[
    _type == "work" && defined(slug.current) && seo.robots.noIndex != true
  ] | order(orderRank) {
    _type,
    title,
    "slug": slug.current,
    "client": client->title,
    "description": coalesce(seo.description, hero.intro)
  }
}`;
