/** BASE URL FOR BACKEND API. NEXT_PUBLIC_API_URL replaces it in the smoke tests. */
const baseURL = process.env.NEXT_PUBLIC_API_URL || "https://api.aghoghomena.com";
const resumeLink = "/AkasukpeAghoghomena-Resume.pdf";

const twitterHandle = "EdolorHacks";
const twitterUrl = "https://x.com/EdolorHacks";
const linkedinUrl = "https://linkedin.com/in/aghoghomena-akasukpe";
const githubUrl = "https://github.com/edolor";

const emailUrl = "me@aghoghomena.com";

const PATHS = {
  contact: "/contact/create-message/",
  about: "/about/",
  health: "/",
};

export {
  baseURL,
  PATHS,
  twitterHandle,
  twitterUrl,
  linkedinUrl,
  githubUrl,
  emailUrl,
  resumeLink,
};
