import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { learner } from "@/server/auth";
import { word } from "@/server/services/catalog";
import { db } from "@/server/repositories/db";
import { AudioButton } from "@/features/lesson/audio";
import { Enroll, SaveWordButton } from "@/features/lesson/actions";
import { PhoneticBadge, SinoBadge } from "@/components/common";
import { analyzePronunciation } from "@/lib/korean/phonology";
import { conjugateKorean } from "@/lib/korean/conjugation";
import { disassembleToJamo } from "@/lib/korean/hangul";

export default async function WordDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await learner(`/words/${id}`);
  const [sense, saved] = await Promise.all([
    word(id),
    db.savedWord.findUnique({
      where: { userId_senseId: { userId: user.id, senseId: id } },
    }),
  ]);
  if (!sense) notFound();

  const phon = analyzePronunciation(sense.word.hangul);
  const conj =
    sense.word.hangul.endsWith("다") &&
    (sense.pos === "Động từ" || sense.pos === "Tính từ")
      ? conjugateKorean(sense.word.hangul, sense.irregular)
      : null;
  const jamos = disassembleToJamo(sense.word.hangul);

  return (
    <div className="narrow stack">
      <Link href="/dictionary" className="textlink">
        <ChevronLeft size={16} /> Quay lại Từ điển
      </Link>

      <section className="panel stack">
        <div className="between">
          <div>
            <div className="hangul" lang="ko">{sense.word.hangul}</div>
            <div className="row" style={{ gap: 8, marginTop: 6 }}>
              <strong style={{ fontSize: "1.1rem" }}>{sense.romanization}</strong>
              <PhoneticBadge
                written={sense.word.hangul}
                pronounced={sense.pronunciation}
              />
              <SinoBadge hanja={sense.word.hanja} sinoVi={sense.sinoVi} />
              {sense.level && <span className="level-pill">TOPIK {sense.level}</span>}
              <span className="chip">{sense.pos}</span>
            </div>
          </div>
          <div className="row">
            <AudioButton text={sense.word.hangul} label="Nghe" />
            <SaveWordButton senseId={sense.id} initialSaved={!!saved} />
          </div>
        </div>

        <p style={{ fontSize: "1.25rem", color: "var(--foreground)", fontWeight: 600 }}>
          {sense.meaningVi}
        </p>
        {sense.usageNote && (
          <div className="panel" style={{ background: "var(--paper)", padding: 14 }}>
            <strong>Ghi chú sử dụng & Biến âm:</strong> {sense.usageNote}
          </div>
        )}

        <div>
          <small>Cấu tạo Jamo: </small>
          <span lang="ko" style={{ letterSpacing: "0.2em", fontWeight: 600 }}>
            {jamos.join(" · ")}
          </span>
        </div>

        {phon.rules.length > 0 && (
          <div className="stack" style={{ gap: 6 }}>
            <strong>Quy tắc biến âm áp dụng:</strong>
            {phon.rules.map((r, i) => (
              <small key={i}>
                • <span className="phon-badge">{r.nameKo}</span> {r.explainVi}
              </small>
            ))}
          </div>
        )}

        <Enroll ids={[sense.id]} label="Thêm từ này vào lịch ôn FSRS" />
      </section>

      {conj && (
        <section className="panel stack">
          <h2>Bảng chia đuôi & Kính ngữ ({conj.base})</h2>
          <small>{conj.ruleNoteVi}</small>
          <div className="scroll">
            <table>
              <tbody>
                <tr>
                  <th scope="row">Trang trọng (-습니다/ㅂ니다)</th>
                  <td lang="ko" style={{ fontWeight: 700 }}>{conj.formalPresent}</td>
                  <td><AudioButton text={conj.formalPresent} /></td>
                </tr>
                <tr>
                  <th scope="row">Lịch sự thân mật (-아요/어요)</th>
                  <td lang="ko" style={{ fontWeight: 700 }}>{conj.politePresent}</td>
                  <td><AudioButton text={conj.politePresent} /></td>
                </tr>
                <tr>
                  <th scope="row">Quá khứ (-았/었어요)</th>
                  <td lang="ko" style={{ fontWeight: 700 }}>{conj.politePast}</td>
                  <td><AudioButton text={conj.politePast} /></td>
                </tr>
                <tr>
                  <th scope="row">Tương lai (-(으)ㄹ 거예요)</th>
                  <td lang="ko" style={{ fontWeight: 700 }}>{conj.politeFuture}</td>
                  <td><AudioButton text={conj.politeFuture} /></td>
                </tr>
                <tr>
                  <th scope="row">Kính ngữ (-(으)세요)</th>
                  <td lang="ko" style={{ fontWeight: 700 }}>{conj.honorific}</td>
                  <td><AudioButton text={conj.honorific.split(" ")[0]} /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {sense.examples.length > 0 && (
        <section className="panel stack">
          <h2>Câu ví dụ thực tế</h2>
          <div>
            {sense.examples.map((ex) => (
              <div className="line" key={ex.id}>
                <div className="grow">
                  <div lang="ko" style={{ fontWeight: 600 }}>{ex.text}</div>
                  <div className="row" style={{ gap: 6, marginTop: 2 }}>
                    <PhoneticBadge written={ex.text} pronounced={ex.pronunciation} />
                    <small>{ex.romanization}</small>
                  </div>
                  <p>{ex.translationVi}</p>
                </div>
                <AudioButton text={ex.text} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
