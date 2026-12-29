import type { ExpoConfig } from "expo/config";
import { siteConfig } from "@blog/site/config";

const config: ExpoConfig = {
  name: siteConfig.name,
  description: siteConfig.blog.homeDescription,
  slug: "blog",
  scheme: "blog",
  userInterfaceStyle: "automatic",
  orientation: "default",
  web: {
    bundler: "metro",
  },
  plugins: ["expo-font"],
  experiments: {
    typedRoutes: true,
  },
};

export default config;
