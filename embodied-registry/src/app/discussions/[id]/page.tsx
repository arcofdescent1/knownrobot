import ThreadPage from "@/app/artifacts/[slug]/discussions/[id]/page";
import { readDiscussionThread } from "@/lib/community-reader";
import { pageMetadata } from "@/lib/seo";
type Props = {params:Promise<{id:string}>};
export async function generateMetadata({params}:Props){
  const {id}=await params;
  const result=await readDiscussionThread(id);
  if(!result || result.thread.artifact_id) return {};
  return pageMetadata("/discussions/"+id,result.thread.title,result.thread.body.slice(0,155));
}
export default async function Page({params}:Props){
  return <ThreadPage params={Promise.resolve({slug:"",id:(await params).id})}/>;
}
