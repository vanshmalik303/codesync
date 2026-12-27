function Avatar({ user }) {
  return (
    <span
      className="avatar"
      style={{ backgroundColor: user.color }}
      title={user.isLocal ? `${user.name} (you)` : user.name}
    >
      {user.name.charAt(0).toUpperCase()}
    </span>
  );
}

export default Avatar;
