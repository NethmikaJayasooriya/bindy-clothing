import type { Metadata } from "next";
import { Suspense } from "react";
import CollectionPage from "@/components/CollectionPage";
import CollectionLoading from "@/components/CollectionLoading";
import JsonLd from "@/components/JsonLd";
import { pageMetadata, collectionSchema, breadcrumbs } from "@/lib/seo";
import { readPublicStore } from "@/lib/server/store-repository";
export async function generateMetadata({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}):Promise<Metadata> {
  const query = await searchParams;
  return { ...pageMetadata("Shop All Women's Clothing · BINDY Clothing Collection", "Shop the full BINDY Clothing collection: dresses, tops, blouses, skirts, trousers and matching sets. Browse available pieces by category, colour, size and occasion.", "/collection"), ...(Object.keys(query).length ? {robots:{index:false,follow:true}} : {}) };
}
async function CollectionWithSchema() {
  const {products} = await readPublicStore();
  return <><JsonLd data={collectionSchema("BINDY Clothing collection", "/collection", products)}/><JsonLd data={breadcrumbs([{name:"Home",path:"/"},{name:"Collection",path:"/collection"}])}/><CollectionPage/></>;
}

export default function Collection() {
  return <Suspense fallback={<CollectionLoading />}><CollectionWithSchema /></Suspense>;
}
