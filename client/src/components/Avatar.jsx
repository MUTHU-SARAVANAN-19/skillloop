// A round avatar: the profile image if there is one, otherwise the first letter.
const sizes = { sm: 'h-8 w-8 text-sm', md: 'h-12 w-12 text-lg', lg: 'h-16 w-16 text-2xl' };

export default function Avatar({ user, size = 'md' }) {
  if (user?.profileImage) {
    return (
      <img
        src={user.profileImage}
        alt=""
        className={`${sizes[size]} shrink-0 rounded-full object-cover`}
      />
    );
  }
  return (
    <span
      className={`${sizes[size]} flex shrink-0 items-center justify-center rounded-full bg-violet-100 font-semibold text-violet-700`}
      aria-hidden="true"
    >
      {(user?.name || '?').charAt(0).toUpperCase()}
    </span>
  );
}
