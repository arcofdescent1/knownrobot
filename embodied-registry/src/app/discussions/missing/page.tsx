import Link from "next/link";
import {SiteHeader} from "@/components/site-header";
export const metadata={title:"Discussion unavailable",robots:{index:false,follow:true}};
export default function MissingDiscussion(){
 return <><SiteHeader/><main className="editorial-page"><h1>Discussion unavailable</h1>
 <p>This discussion may have moved or been removed.</p><Link href="/discussions">Browse community discussions</Link></main></>;
}
