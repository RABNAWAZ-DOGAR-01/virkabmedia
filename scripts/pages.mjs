// Central manifest of every route this site needs, mapped to its source
// Framer export file. Shared by build-all.mjs and any future regeneration.
export const pages = [
  { route: '/', file: './shinta.framer.media/index.html', name: 'Home' },
  { route: '/about-us', file: './shinta.framer.media/about-us.html', name: 'AboutUs' },
  { route: '/projects', file: './shinta.framer.media/projects.html', name: 'Projects' },
  { route: '/blog', file: './shinta.framer.media/blog.html', name: 'Blog' },
  { route: '/contact', file: './shinta.framer.media/contact.html', name: 'Contact' },
  { route: '/legal/privacy-policy', file: './shinta.framer.media/legal/privacy-policy.html', name: 'PrivacyPolicy' },
  { route: '/legal/terms-of-service', file: './shinta.framer.media/legal/terms-of-service.html', name: 'TermsOfService' },
  { route: '/projects/bima', file: './shinta.framer.media/projects/bima.html', name: 'ProjectBima' },
  { route: '/projects/kresna', file: './shinta.framer.media/projects/kresna.html', name: 'ProjectKresna' },
  { route: '/projects/mandala', file: './shinta.framer.media/projects/mandala.html', name: 'ProjectMandala' },
  { route: '/projects/pandawa', file: './shinta.framer.media/projects/pandawa.html', name: 'ProjectPandawa' },
  { route: '/projects/rama', file: './shinta.framer.media/projects/rama.html', name: 'ProjectRama' },
  { route: '/projects/sadewa', file: './shinta.framer.media/projects/sadewa.html', name: 'ProjectSadewa' },
  { route: '/blog/how-a-social-media-agency-helps-brands-grow-faster', file: './shinta.framer.media/blog/how-a-social-media-agency-helps-brands-grow-faster.html', name: 'BlogAgencyHelpsBrands' },
  { route: '/blog/how-podcasts-help-brands-build-trust-on-social-media', file: './shinta.framer.media/blog/how-podcasts-help-brands-build-trust-on-social-media.html', name: 'BlogPodcastsBuildTrust' },
  { route: '/blog/turning-social-media-ideas-into-clear-content-plans', file: './shinta.framer.media/blog/turning-social-media-ideas-into-clear-content-plans.html', name: 'BlogIdeasIntoContentPlans' },
  { route: '/blog/why-good-copywriting-matters', file: './shinta.framer.media/blog/why-good-copywriting-matters.html', name: 'BlogCopywritingMatters' },
  { route: '/blog/why-great-social-media-is-never-a-one-person-job', file: './shinta.framer.media/blog/why-great-social-media-is-never-a-one-person-job.html', name: 'BlogNeverOnePersonJob' },
  { route: '/blog/why-video-calls-improve-social-media-content-quality', file: './shinta.framer.media/blog/why-video-calls-improve-social-media-content-quality.html', name: 'BlogVideoCallsQuality' },
];

// The 404 page is rendered for unmatched routes, not its own route.
export const notFoundPage = { file: './shinta.framer.media/404.html', name: 'NotFound' };
