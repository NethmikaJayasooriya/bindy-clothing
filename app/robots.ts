import type {MetadataRoute} from "next";
import {SITE_URL} from "@/lib/seo";

const PRIVATE = ["/admin","/api/","/checkout","/account","/payment/","/returns/start","/test"];
// Search and AI answer crawlers are welcomed explicitly so BINDY Clothing can be
// cited in Google AI Overviews, ChatGPT search, Perplexity, Claude and Copilot.
const AI_AND_SEARCH_BOTS = ["Googlebot","Bingbot","Google-Extended","GPTBot","OAI-SearchBot","ChatGPT-User","ClaudeBot","Claude-SearchBot","Claude-User","PerplexityBot","Perplexity-User","Applebot","Applebot-Extended","DuckAssistBot","CCBot"];

export default function robots():MetadataRoute.Robots{
  return {
    rules:[
      {userAgent:AI_AND_SEARCH_BOTS,allow:["/","/llms.txt"],disallow:PRIVATE},
      {userAgent:"*",allow:"/",disallow:PRIVATE},
    ],
    sitemap:`${SITE_URL}/sitemap.xml`,
    host:SITE_URL,
  };
}
