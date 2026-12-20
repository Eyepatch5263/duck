import { auth, currentUser } from "@clerk/nextjs/server";

export async function currentAuthSession() {
  const { userId } = await auth();
  return userId ? { user: { id: userId } } : null;
}

export async function session() {
  const { userId } = await auth();
  if (!userId) return null;

  const user = await currentUser();
  const login =
    user?.username ||
    user?.primaryEmailAddress?.emailAddress?.split("@")[0] ||
    userId;
  const name =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") || login;
  const email = user?.primaryEmailAddress?.emailAddress || "";
  const image = user?.imageUrl || "";

  return { user: userId, login, name, email, image };
}
