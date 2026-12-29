"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { ApplyLink } from "@/components/ApplyLink";
import { Avatar } from "@/components/Avatar";
import { ask, toast } from "@/components/Feedback";
import { Notice } from "@/components/Notice";
import { OpenChat } from "@/components/profile/OpenChat";
import { getDraft, serverDraft, subscribe, unsent } from "@/components/register/draft";
import { camp } from "@/content";
import { steps, validate, type Values } from "@/form";
import { ApplyError, getAnswers, getStatus, sendAnswer, type ApplyStatus } from "@/lib/applicant";
import type { ApplyResult } from "@/lib/apply";
import { dayText, rangeText, stampText } from "@/lib/dates";
import { loadSession, loginUrl, useSession } from "@/lib/session";
import { signOut } from "@/lib/sign-out";
import { useStaff } from "@/lib/staff";
import { currentPhase, useToday } from "@/lib/today";

type Loaded = { status: ApplyStatus; values?: Values };

const PROBLEMS: Record<string, string> = {
  signed_out: "หมดเวลาเข้าสู่ระบบ รีเฟรชหน้านี้แล้วเข้าสู่ระบบอีกครั้ง",
  confirm_closed: "เลยกำหนดยืนยันสิทธิ์แล้ว ติดต่อทีมงานค่าย",
  already_declined: "น้องสละสิทธิ์ไปแล้ว ถ้ากดผิดให้ติดต่อทีมงานค่าย",
  not_accepted: "ผลของน้องมีการเปลี่ยนแปลง รีเฟรชหน้านี้เพื่อดูผลล่าสุด",
  offline: "บันทึกไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง",
};

export function Profile() {
  const router = useRouter();
  const { user } = useSession();
  const staff = useStaff();
  const draft = useSyncExternalStore(subscribe, getDraft, serverDraft);
  const [loaded, setLoaded] = useState<Loaded>();
  const [failed, setFailed] = useState(false);
  const [thanks, setThanks] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let live = true;
    (async () => {
      const me = await loadSession();
      if (!live) return;
      if (!me.user) return router.replace(loginUrl("/profile"));
      const justSent = new URLSearchParams(location.search).has("submitted");
      if (justSent) history.replaceState(null, "", "/profile");
      setThanks(justSent);
      try {
        const status = await getStatus();
        if (!live) return;
        setFailed(false);
        setLoaded((old) => ({ status, values: old?.values }));
        // ดึงคำตอบได้เฉพาะช่วงที่ยังแก้ใบสมัครได้
        const values = status.submitted && status.canEdit ? await getAnswers().then((a) => a.values, () => undefined) : undefined;
        if (live) setLoaded({ status, values });
      } catch (e) {
        if (!live) return;
        if (e instanceof ApplyError && e.status === 401) return router.replace(loginUrl("/profile", "expired"));
        setFailed(true);
      }
    })();
    return () => {
      live = false;
    };
  }, [router, round]);

  if (!user || (!loaded && !failed)) return <div className="loading" role="status">กำลังโหลด…</div>;

  const hasDraft = unsent(draft) && draft.email === user.email;
  const status = loaded?.status;
  const values = loaded?.values ?? (hasDraft && status && !status.submitted ? draft.values : undefined);

  return (
    <>
      {thanks && status?.submitted && (
        <Notice tone="success" role="status"><strong>ส่งใบสมัครเรียบร้อยแล้ว!</strong> ขอบคุณที่สมัครนะ ติดตามผลการคัดเลือกได้ที่หน้านี้</Notice>
      )}
      <section className="card profile-head" aria-labelledby="profile-name">
        <Avatar user={user} />
        <div className="profile-head__text">
          <p className="kicker">Profile</p>
          <h1 id="profile-name">{user.name || user.email}</h1>
          <p>{user.email}</p>
          {staff && <span><Link className="chip chip--info" href="/admin">ทีมงาน</Link></span>}
        </div>
        <button className="button button--quiet button--small" type="button" onClick={() => void signOut()}>ออกจากระบบ</button>
      </section>

      <div className="profile-grid">
        <div>
          {status ? (
            <StatusCard status={status} hasDraft={hasDraft} onResult={(result) => setLoaded({ status: { ...status, result } as ApplyStatus, values })} />
          ) : (
            <section className="card status-card">
              <h2>โหลดสถานะไม่สำเร็จ</h2>
              <p>ใบสมัครที่ส่งไว้ยังอยู่ครบ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง</p>
              <div className="actions"><button className="button" type="button" onClick={() => setRound(round + 1)}>ลองอีกครั้ง</button></div>
            </section>
          )}
          {status?.submitted && beforeAnswer(status.result) && <OpenChat />}
          {status && (status.submitted || values) && <Summary status={status} values={values} />}
        </div>
        <Phases />
      </div>
    </>
  );
}

const beforeAnswer = (result: ApplyResult | null) =>
  !result || result.status === "pending" || result.status === "waitlist" || (result.status === "accepted" && result.answer === "");

type Card = { chip: string; tone: "muted" | "info" | "success" | "warn" | "danger"; title: string; text: ReactNode[]; actions?: ReactNode };

function StatusCard({ status, hasDraft, onResult }: { status: ApplyStatus; hasDraft: boolean; onResult: (r: ApplyResult) => void }) {
  const [sending, setSending] = useState(false);

  const respond = async (answer: "confirmed" | "declined") => {
    const yes = answer === "confirmed";
    const sure = await ask({
      title: yes ? "ยืนยันสิทธิ์เข้าค่าย?" : "สละสิทธิ์เข้าค่าย?",
      text: yes ? `ยืนยันว่าน้องจะเข้าร่วมค่ายครบทั้ง 3 วัน 2 คืน (${rangeText(camp.phases.camp)})` : "เมื่อสละสิทธิ์แล้ว สิทธิ์จะส่งต่อให้ตัวสำรองทันที และยกเลิกไม่ได้",
      ok: yes ? "ยืนยันสิทธิ์" : "สละสิทธิ์",
      danger: !yes,
    });
    if (!sure) return;
    setSending(true);
    try {
      onResult((await sendAnswer(answer)).result);
      toast(yes ? "ยืนยันสิทธิ์เรียบร้อย เจอกันที่ค่าย!" : "สละสิทธิ์เรียบร้อย", "success");
    } catch (e) {
      toast(PROBLEMS[e instanceof ApplyError ? e.code : ""] ?? "บันทึกไม่สำเร็จ ลองอีกครั้ง", "danger");
    } finally {
      setSending(false);
    }
  };

  const decline = <button className="button button--danger" type="button" disabled={sending} onClick={() => respond("declined")}>สละสิทธิ์</button>;
  const accept = <button className="button button--primary" type="button" disabled={sending} aria-busy={sending} onClick={() => respond("confirmed")}>ยืนยันสิทธิ์เข้าค่าย</button>;
  const card = cardOf(status, hasDraft, accept, decline);

  return (
    <section className="card status-card" aria-live="polite">
      <span className={`chip chip--${card.tone}`}>{card.chip}</span>
      <h2>{card.title}</h2>
      {card.text.map((t, i) => <p key={i}>{t}</p>)}
      {card.actions && <div className="actions">{card.actions}</div>}
    </section>
  );
}

function cardOf(status: ApplyStatus, hasDraft: boolean, accept: ReactNode, decline: ReactNode): Card {
  const form = (label: string, primary = true) => <ApplyLink className={`button${primary ? " button--primary" : ""}`}>{label}</ApplyLink>;
  const { apply, announce, camp: days } = camp.phases;

  if (!status.submitted) {
    const open = status.ready && status.open;
    const until = (status.ready && status.closeAt) || apply.end;
    if (hasDraft)
      return {
        chip: "ร่างใบสมัคร",
        tone: "muted",
        title: "ใบสมัครยังไม่ได้ส่ง",
        text: [open ? `กรอกต่อให้ครบแล้วกดส่งภายใน ${dayText(until)}` : "ตอนนี้ยังส่งใบสมัครไม่ได้ แต่กรอกร่างต่อได้", "ร่างเก็บไว้ในเครื่องนี้เท่านั้น"],
        actions: form("กรอกใบสมัครต่อ"),
      };
    return {
      chip: "ยังไม่ได้สมัคร",
      tone: "muted",
      title: "ยังไม่ได้สมัคร",
      text: [open ? `เปิดรับสมัครถึง ${dayText(until)} ระบบบันทึกร่างให้ระหว่างกรอก` : "ตอนนี้ปิดรับสมัครอยู่ เข้าไปอ่านโจทย์และกรอกร่างได้ แต่ยังส่งใบสมัครไม่ได้"],
      actions: open ? form("เริ่มกรอกใบสมัคร") : form("ดูใบสมัคร", false),
    };
  }

  const edit = status.canEdit && form("ดู / แก้ไขใบสมัคร", false);
  const { result } = status;
  if (!result)
    return {
      chip: "ส่งใบสมัครแล้ว",
      tone: "info",
      title: "ส่งใบสมัครเรียบร้อย",
      text: [
        `ประกาศผลวันที่ ${dayText(announce.start)} กลับมาดูผลที่หน้านี้ด้วยบัญชี Google เดิม`,
        ...(hasDraft && edit ? ["มีการแก้ไขที่ยังไม่ได้ส่งค้างอยู่ในเครื่องนี้"] : []),
        ...(edit ? [] : ["ใบสมัครนี้แก้ไขไม่ได้แล้ว ถ้ามีข้อมูลผิดให้ติดต่อทีมงานค่าย"]),
      ],
      actions: edit,
    };
  if (result.status === "pending")
    return { chip: "รอผล", tone: "info", title: "ใบสมัครของน้องยังไม่มีผล", text: ["ประกาศผลแล้ว แต่ใบสมัครของน้องยังไม่มีผล ติดต่อทีมงานค่าย"], actions: edit };
  if (result.status === "rejected")
    return { chip: "ไม่ผ่านการคัดเลือก", tone: "danger", title: "ขอบคุณที่สมัครนะ", text: ["รอบนี้น้องยังไม่ผ่านการคัดเลือก แต่ความตั้งใจของน้องมีค่ามาก หวังว่าจะได้เจอกันในกิจกรรมครั้งต่อไป"] };
  if (result.status === "waitlist")
    return {
      chip: "ตัวสำรอง",
      tone: "warn",
      title: result.waitlistRank ? `น้องเป็นตัวสำรองลำดับที่ ${result.waitlistRank}` : "น้องเป็นตัวสำรอง",
      text: ["ถ้ามีที่ว่าง ผลในหน้านี้จะเปลี่ยนเป็น “ผ่านการคัดเลือก” และพี่ๆ จะติดต่อไป", "แวะกลับมาเช็กหน้านี้อีกครั้งนะ"],
    };
  if (result.answer === "confirmed")
    return {
      chip: "ยืนยันสิทธิ์แล้ว",
      tone: "success",
      title: "ยืนยันสิทธิ์แล้ว เจอกันที่ค่าย!",
      text: [`ค่ายจัดวันที่ ${rangeText(days)} รายละเอียดการเดินทางและสิ่งที่ต้องเตรียมจะแจ้งทางอีเมลและเบอร์โทรที่ให้ไว้`],
      actions: result.canAnswer && decline,
    };
  if (result.answer === "declined") return { chip: "สละสิทธิ์", tone: "muted", title: "สละสิทธิ์แล้ว", text: ["ขอบคุณที่แจ้งให้ทราบ หวังว่าจะได้เจอกันในโอกาสหน้า"] };
  return {
    chip: "ผ่านการคัดเลือก",
    tone: "success",
    title: "ยินดีด้วย! น้องผ่านการคัดเลือก",
    text: [
      result.canAnswer
        ? `กรุณายืนยันสิทธิ์เข้าค่าย${result.confirmBy ? `ภายใน ${dayText(result.confirmBy)}` : "เพื่อรักษาที่ของน้อง"} ถ้าไม่ยืนยันภายในเวลา สิทธิ์จะส่งต่อให้ตัวสำรอง`
        : "เลยกำหนดยืนยันสิทธิ์แล้ว ติดต่อทีมงานค่าย",
    ],
    actions: result.canAnswer && <>{accept}{decline}</>,
  };
}

const CLIP = steps.flatMap((s) => s.fields).find((f) => f.type === "youtube");

function Summary({ status, values }: { status: ApplyStatus; values?: Values }) {
  const v = values ?? {};
  const clip = CLIP && v[CLIP.id] && !validate(CLIP, v) ? v[CLIP.id].trim() : "";
  const rows: [string, ReactNode][] = [
    ...(values
      ? ([
          ["ชื่อ-นามสกุล", [v.firstName, v.lastName].filter(Boolean).join(" ")],
          ["ชื่อเล่น", v.nickname],
          ["ชั้นเรียน", v.grade],
          ["โรงเรียน", [v.school, v.province].filter(Boolean).join(" · ")],
          ["แผนการเรียน", v.track],
          ["คลิปแนะนำตัว", clip && <a href={/^https?:\/\//.test(clip) ? clip : `https://${clip}`} target="_blank" rel="noopener noreferrer">เปิดคลิปบน YouTube</a>],
        ] as [string, ReactNode][])
      : []),
    ...(status.submitted ? ([["เลขที่ใบสมัคร", status.id], ["บันทึกล่าสุด", stampText(status.at)]] as [string, ReactNode][]) : []),
  ];
  return (
    <section className="card" aria-labelledby="summary-title">
      <h2 className="card__title" id="summary-title">สรุปใบสมัคร</h2>
      <dl className="summary">
        {rows.map(([label, value]) => <Row key={label} label={label} value={value} />)}
      </dl>
    </section>
  );
}

const Row = ({ label, value }: { label: string; value: ReactNode }) => (
  <>
    <dt>{label}</dt>
    <dd>{value || "–"}</dd>
  </>
);

function Phases() {
  const phases: { title: string; fullTitle?: string; start: string; end: string }[] = Object.values(camp.phases);
  const today = useToday();
  const current = currentPhase(phases, today);
  return (
    <section className="card" aria-labelledby="phases-title">
      <h2 className="card__title" id="phases-title">กำหนดการ</h2>
      <p className="card__sub">ขั้นตอนตั้งแต่สมัครจนถึงวันค่าย</p>
      <ol className="phase-list">
        {phases.map((p, i) => {
          const done = p.end < today;
          return (
            <li key={p.title} className={done ? "is-done" : i === current ? "is-current" : undefined} aria-current={!done && i === current ? "step" : undefined}>
              <i /><b>{p.fullTitle ?? p.title}</b><span>{rangeText(p)}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
