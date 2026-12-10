import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { getCanonicalProductId } from "@/lib/products";
import { readPublicStore } from "@/lib/server/store-repository";
import ProductDetail from "@/components/ProductDetail";
import JsonLd from "@/components/JsonLd";
import { pageMetadata, productSchema, breadcrumbs, CATEGORY_PAGES, snippet } from "@/lib/seo";
export const dynamic = "force-dynamic";
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata> {
 const {slug}=await params;
 const id=getCanonicalProductId(slug);
 if(id!==slug)permanentRedirect(`/product/${id}`);
 const p=(await readPublicStore()).products.find(p=>p.id===id);
 if(!p)notFound();
 const kind:Record<string,string>={"Dresses":"Women's Dress","Tops & Blouses":"Women's Top","Skirts & Pants":"Women's Bottoms","Two Piece Sets":"Women's Two-Piece Set"};
 const label=kind[p.category];
 return pageMetadata(label?`${p.name} · ${label}`:p.name,snippet(`${p.name} by BINDY Clothing. ${p.description}`),`/product/${p.id}`,p.image);
}
export default async function ProductPage({params}:{params:Promise<{slug:string}>}) {
 const id=getCanonicalProductId((await params).slug);
 if(id!==(await params).slug) permanentRedirect(`/product/${id}`);
 const store=await readPublicStore();
 const product=store.products.find(p=>p.id===id);
 if(!product) notFound();
 const category=Object.entries(CATEGORY_PAGES).find(([,v])=>v.name===product.category);
 return <><JsonLd data={productSchema(product,store)}/><JsonLd data={breadcrumbs([{name:"Home",path:"/"},{name:"Collection",path:"/collection"},...(category?[{name:category[1].name,path:`/collection/${category[0]}`}]:[]),{name:product.name,path:`/product/${product.id}`}])}/><ProductDetail key={product.id} product={product}/></>;
}
