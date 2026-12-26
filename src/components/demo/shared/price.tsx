import { formatIqd } from "@/components/site/types";

export function Price({ value }: { value: number }) {
  return <bdi dir="ltr">{formatIqd(value)}</bdi>;
}
