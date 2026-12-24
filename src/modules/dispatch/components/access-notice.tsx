import s from './screens.module.css'

export function AccessNotice({ suspended }: { suspended?: boolean }) {
  return (
    <section className={s.section}>
      {suspended ? (
        <>
          <h2>Account suspended</h2>
          <p>Makipag-ugnayan sa admin.</p>
        </>
      ) : (
        <>
          <h2>Hintay lang tayo.</h2>
          <p>For approval ang account mo.</p>
        </>
      )}
    </section>
  )
}
