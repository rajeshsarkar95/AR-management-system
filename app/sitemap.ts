import type { MetadataRoute } from 'next'

const baseUrl = 'https://www.arpublicschool.in'

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: Array<{ path: string; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; priority: number }> = [
    { path: '/', changeFrequency: 'weekly', priority: 1 },
    { path: '/about', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/academics', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/facilities', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/admissions', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/gallery', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/contact', changeFrequency: 'monthly', priority: 0.7 },
  ]

  return pages.map(({ path, changeFrequency, priority }) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency,
    priority,
  }))
}
