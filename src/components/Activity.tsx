import { camp } from "@/content";

export function Activity() {
  return (
    <section className="landing-section" id="activity" aria-labelledby="activity-title">
      <h2 id="activity-title">ในค่ายทำอะไรบ้าง?</h2>
      <p className="landing-section__sub">ลองสำรวจทั้ง 5 สายกิจกรรมที่เตรียมไว้ให้น้อง&nbsp;ๆ</p>
      <div className="landing-tracks">
        {camp.tracks.map((track) => (
          <article className="landing-track" key={track.id}>
            <h3>{track.title}</h3>
            <p className="landing-track__hook">{track.hook}</p>
            <p className="landing-track__lead">{track.lead}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
