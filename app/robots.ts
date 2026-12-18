import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/dashboard',
          '/login',
          '/enquiries',
          '/admission',
          '/attendance',
          '/certificateform',
          '/classes',
          '/departments',
          '/event',
          '/exams',
          '/fees',
          '/id-cards',
          '/leave',
          '/library',
          '/notices',
          '/payroll',
          '/reporthub',
          '/salary',
          '/settings',
          '/sms',
          '/staff',
          '/studentprom',
          '/students',
          '/students-menu',
          '/subjects',
          '/teachers',
          '/teachers-menu',
          '/teacharprom',
          '/timetable',
          '/transport',
          '/api/',
        ],
      },
    ],
    sitemap: 'https://www.arpublicschool.in/sitemap.xml',
  }
}
