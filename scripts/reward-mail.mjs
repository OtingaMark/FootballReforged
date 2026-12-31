// Private worker. The gateway resolves member IDs to verified addresses and
// must persist the Idempotency-Key before accepting a delivery.
export async function deliver(db, env = process.env, send = fetch) {
  if (!env.REWARD_MAIL_URL?.startsWith("https://") || !env.REWARD_MAIL_TOKEN)
    return "disabled";
  await db.query("begin");
  try {
    const { rows } =
      await db.query(`select o.* from loyalty.outbox o join loyalty.valid m on m.member=o.recipient
 where status='queued' and attempts<5 and (not optional or m.opt_in)
 and kind in ('qualified','expired','rejected','top-enter','top-exit','launch','closing','closed','milestone','review','privilege')
 order by created limit 1 for update of o skip locked`);
    const job = rows[0];
    let result = "idle";
    if (job) {
      const response = await send(env.REWARD_MAIL_URL, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(5000),
        headers: {
          Authorization: "Bearer " + env.REWARD_MAIL_TOKEN,
          "Content-Type": "application/json",
          "Idempotency-Key": job.event,
        },
        body: JSON.stringify({ member: job.recipient, template: job.kind }),
      }).catch(() => null);
      result = response?.ok ? "accepted" : "queued";
      await db.query(
        "update loyalty.outbox set status=$1,attempts=attempts+1 where event=$2",
        [result, job.event],
      );
    }
    await db.query("commit");
    return result;
  } catch (e) {
    await db.query("rollback");
    throw e;
  }
}
