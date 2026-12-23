import { Home } from "@/components/Home";
import { camp } from "@/content";
import "./home.css";

export default function Page() {
  return <Home look={camp.look} />;
}
