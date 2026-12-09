"use client";

import { useActionState, useState } from "react";
import { RichTextEditor } from "@/features/articles/components/rich-text-editor";
import { Button, Card } from "@/shared/components/ui";
import { archiveHadithDiscussion, saveHadithDiscussion } from "./hadith-discussions.actions";
import { publicationUploadError } from "./publication-upload";
import type { HadithDiscussion, PublicationKind } from "./hadith-discussions.server";

const field = { display: "grid", gap: 6, marginBlock: 12 };

export function HadithDiscussionForm({ kind, initial, classifications }: { kind: PublicationKind; initial?: HadithDiscussion; classifications: string[] }) {
  const ijazah = kind === "ijazat";
  const textLabel = ijazah ? "نص الإجازة" : "نص المذاكرة";
  const [uploadError, setUploadError] = useState<string>();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [classification, setClassification] = useState(initial?.classification ?? "");
  const [status, setStatus] = useState(initial?.status ?? "published");
  const [content, setContent] = useState(initial?.content ?? "");
  const [error, action, saving] = useActionState(saveHadithDiscussion.bind(null, kind, initial?.id ?? null), "");
  const [archiveError, archive, archiving] = useActionState(archiveHadithDiscussion.bind(null, kind, initial?.id ?? 0), "");

  return (
    <Card>
      <form action={action} onSubmit={event => {
        const files = Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>('input[type="file"]'))
          .flatMap(input => Array.from(input.files ?? []));
        const message = publicationUploadError(files);
        setUploadError(message);
        if (message) event.preventDefault();
      }}>
        <fieldset disabled={saving} style={{ border: 0, padding: 0 }}>
          <label style={field}>العنوان<input className="ui-input" name="title" value={title} onChange={event => setTitle(event.target.value)} required maxLength={255} /></label>
          {!ijazah && <label style={field}>التصنيف العلمي
            <input className="ui-input" name="classification" list="discussion-classifications" required maxLength={180} value={classification} onChange={event => setClassification(event.target.value)} />
            <datalist id="discussion-classifications">{classifications.map(value => <option key={value} value={value} />)}</datalist>
          </label>}
          <span>{textLabel}</span>
          <RichTextEditor imageScope="hadithDiscussions" value={content} onChange={setContent} ariaLabel={textLabel} placeholder={textLabel + "…"} />
          <input type="hidden" name="content" value={content} />
          <label style={field}>ملف PDF<input name="pdf" type="file" accept=".pdf,application/pdf" /></label>
          {initial?.pdf_url && <label><input type="checkbox" name="remove_pdf" value="1" /> إزالة ملف PDF الحالي</label>}
          {ijazah ? <>
            <label style={field}>فيديو MP4<input name="video" type="file" accept=".mp4,video/mp4" /></label>
            {initial?.video_url && <label><input type="checkbox" name="remove_video" value="1" /> إزالة الفيديو الحالي</label>}
            <p>للنشر أضف نصًا أو ملف PDF أو فيديو MP4.</p>
          </> : <>
            <label style={field}>ملف Word<input name="word" type="file" accept=".docx" /></label>
            {initial?.word_url && <label><input type="checkbox" name="remove_word" value="1" /> إزالة ملف Word الحالي</label>}
          </>}
          <label style={field}>حالة النشر
            <select className="ui-input" name="status" value={status} onChange={event => setStatus(event.target.value === "published" ? "published" : "draft")}>
              <option value="draft">مسودة</option>
              <option value="published">منشورة</option>
            </select>
          </label>
          <Button type="submit" disabled={saving}>{saving ? "جارٍ الحفظ…" : ijazah ? "حفظ الإجازة" : "حفظ المذاكرة"}</Button>
        </fieldset>
        {(uploadError || error) && <p role="alert">{uploadError || error}</p>}
      </form>
      {initial && <>
        <p>
          {initial.pdf_url && <a href={"/api/scientific-publications/" + kind + "/" + initial.id + "/attachments/pdf"}>تنزيل PDF</a>}
          {" "}
          {initial.video_url && <a href={"/api/scientific-publications/" + kind + "/" + initial.id + "/attachments/video"}>فتح الفيديو</a>}
          {" "}
          {initial.word_url && <a href={"/api/scientific-publications/" + kind + "/" + initial.id + "/attachments/word"}>تنزيل Word</a>}
        </p>
        <details>
          <summary>{ijazah ? "أرشفة الإجازة" : "أرشفة المذاكرة"}</summary>
          <form action={archive}>
            <p>سيُخفى المحتوى من الموقع مع الاحتفاظ بالسجل ومرفقاته.</p>
            <Button type="submit" disabled={archiving}>تأكيد الأرشفة</Button>
            {archiveError && <p role="alert">{archiveError}</p>}
          </form>
        </details>
      </>}
    </Card>
  );
}
