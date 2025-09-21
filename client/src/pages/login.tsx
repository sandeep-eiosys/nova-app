import GoogleLogin from "@/components/auth/google-login";
import LocalLogin from "@/components/auth/local-login";

export default function Login() {
  const isProduction = process.env.NODE_ENV === "production";
  return isProduction ? <GoogleLogin /> : <LocalLogin />;
}
