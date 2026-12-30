import { camp } from "@/content";

export function Activity() {
  return (
    <section className="landing-section landing-activity" id="activity" aria-labelledby="activity-title">
      <div className="landing-section__head">
        <div>
          <p className="landing-eyebrow">กิจกรรมในค่าย</p>
          <h2 id="activity-title">ในค่าย<span>ทำอะไรบ้าง?</span></h2>
        </div>
        <p>ลองสำรวจทั้ง 5 สายกิจกรรมที่เตรียมไว้ให้น้อง&nbsp;ๆ</p>
      </div>
      <div className="landing-tracks">
        {camp.tracks.map((track, index) => (
          <article className={`landing-track landing-track--${track.id}`} key={track.id}>
            <div className="landing-track__number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</div>
            <div className="landing-track__body">
              <h3>{track.title}</h3>
              <p className="landing-track__hook">{track.hook}</p>
              <p className="landing-track__lead">{track.lead}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
