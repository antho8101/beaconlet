type IconName =
  | "doorbell"
  | "sun"
  | "moon"
  | "user"
  | "inbox"
  | "chat"
  | "agent"
  | "shield"
  | "extension"
  | "key"
  | "send"
  | "google";

const paths: Record<Exclude<IconName, "google">, string> = {
  doorbell:
    "M12 3.2v1.6M7.2 11.1c0-2.7 2.1-4.8 4.8-4.8s4.8 2.1 4.8 4.8v4.1l1.7 2.4H5.5l1.7-2.4v-4.1ZM10.1 19.3a1.9 1.9 0 0 0 3.8 0",
  sun: "M12 4.2V2.6M12 21.4v-1.6M4.2 12H2.6M21.4 12h-1.6M6.1 6.1 5 5M19 19l-1.1-1.1M17.9 6.1 19 5M5 19l1.1-1.1M12 8.1a3.9 3.9 0 1 1 0 7.8 3.9 3.9 0 0 1 0-7.8Z",
  moon: "M15.4 4.4A7.6 7.6 0 1 0 19.6 15 6.1 6.1 0 0 1 15.4 4.4Z",
  user: "M12 12.2a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8ZM5.4 19.2c.8-3 3.3-4.6 6.6-4.6s5.8 1.6 6.6 4.6",
  inbox: "M4.4 7.2h15.2v11.2H4.4V7.2Zm0 6.4h4.1l1.3 2h4.4l1.3-2h4.1",
  chat: "M5.2 6.2h13.6v9.2H9.1L5.2 18.4V6.2Z",
  agent: "M8.2 8.4h7.6v6.4H8.2V8.4ZM12 8.4V5.8M9.4 18.2h5.2M7 11.2H5.2M18.8 11.2H17",
  shield: "M12 3.6 19 6.4v5.3c0 4.1-2.8 6.9-7 8.7-4.2-1.8-7-4.6-7-8.7V6.4L12 3.6Z",
  extension: "M5 5h6.2v3.4H14V5h5v6.2h-3.4V14H19v5h-6.2v-3.4H10V19H5v-6.2h3.4V10H5V5Z",
  key: "M14.6 9.4a3.4 3.4 0 1 0-3.1 4.7L8.2 17.4H5.6v-2.4l5.1-5.1a3.4 3.4 0 0 0 3.9-.5Z",
  send: "M4.4 12 19.2 5.4 14.8 19l-2.7-5.3L4.4 12Zm7.7 1.7 2.7 5.3",
};

export function Icon({ name, title }: { name: IconName; title?: string }) {
  switch (name) {
    case "google":
      return (
        <svg className="icon google-mark" viewBox="0 0 48 48" aria-hidden={title ? undefined : true} role={title ? "img" : undefined}>
          {title ? <title>{title}</title> : null}
          <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
          <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
          <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
          <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
        </svg>
      );
    case "doorbell":
    case "sun":
    case "moon":
    case "user":
    case "inbox":
    case "chat":
    case "agent":
    case "shield":
    case "extension":
    case "key":
    case "send":
      return (
        <svg
          className="icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="square"
          strokeLinejoin="miter"
          aria-hidden={title ? undefined : true}
          role={title ? "img" : undefined}
        >
          {title ? <title>{title}</title> : null}
          <path d={paths[name]} />
        </svg>
      );
    default: {
      const exhaustive: never = name;
      return exhaustive;
    }
  }
}
