import type { Metadata } from "next";
// Mulish is bundled from npm (no request to Google Fonts at build/dev time).
import "@fontsource-variable/mulish";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import { getAuthProviderName, getCurrentUser } from "./_lib/auth";
import { AuthSessionProvider } from "./_components/auth-session-provider";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: process.env.NEXT_PUBLIC_APP_NAME || "App",
  description: process.env.NEXT_PUBLIC_APP_DESCRIPTION || "",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const provider = getAuthProviderName();
  const content = (
    <div className="flex h-full flex-col overflow-hidden">{children}</div>
  );

  if (provider === "local") {
    const user = await getCurrentUser();
    return (
      <html lang="en">
        <body className="dark antialiased">
          <AuthSessionProvider
            value={{
              provider,
              localUser: user ? { id: user.id, name: user.name } : null,
            }}
          >
            {content}
            <Toaster theme="dark" richColors />
          </AuthSessionProvider>
        </body>
      </html>
    );
  }

  return (
    <html lang="en">
      <body className="dark antialiased">
        <ClerkProvider
          appearance={{
            baseTheme: dark,
          }}
        >
          <AuthSessionProvider value={{ provider, localUser: null }}>
            {content}
            <Toaster theme="dark" richColors />
          </AuthSessionProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
