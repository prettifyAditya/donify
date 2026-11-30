"use client";

const Loader = ({ show = false }) => {

  if (!show) return null;

  return (
    <div className="loading">
      <div className="loading__spinner"></div>
    </div>
  );
};

export default Loader;
