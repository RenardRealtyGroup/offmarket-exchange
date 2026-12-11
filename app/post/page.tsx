import { requireMember } from "@/lib/auth";
import { PostForm } from "@/components/PostForm";

export default async function Post() {
  await requireMember();
  return (
    <main className="band">
      <div className="wrap" style={{ maxWidth: 900 }}>
        <h1>List an off-market deal</h1>
        <p className="mute">Our team reviews every listing before members see it. Nothing is syndicated to public sites.</p>
        <PostForm uploads={Boolean(process.env.BLOB_READ_WRITE_TOKEN)} />
      </div>
    </main>
  );
}
