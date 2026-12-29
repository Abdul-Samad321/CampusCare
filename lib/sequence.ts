import Counter from "@/models/Counter";

export async function nextSequence(
  key: string,
  minimum = 0,
): Promise<number> {
  await Counter.updateOne(
    { key },
    { $max: { sequence: minimum } },
    { upsert: true },
  ).exec();

  const counter = await Counter.findOneAndUpdate(
    { key },
    { $inc: { sequence: 1 } },
    { upsert: true, new: true },
  )
    .lean()
    .exec();

  if (!counter) {
    throw new Error(`Unable to increment sequence "${key}".`);
  }

  return counter.sequence;
}
