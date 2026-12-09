import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "Video Automation",
  url: "http://127.0.0.1:3000",
  repository: "https://github.com/sarfaraz1212/video-automation",
  version: packageJson.version,
  copyright: `© ${currentYear}, Video Automation.`,
  meta: {
    title: "Video Automation admin",
    description: "Briefs and catalog films on Cloudflare D1.",
  },
};
