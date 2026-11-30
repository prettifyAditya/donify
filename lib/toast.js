import toast from "react-hot-toast";

const baseStyle = {
  minWidth: "120px",
  background: "rgba(0,0,0,0.85)",
  color: "#fff",
  fontSize: "13px",
  borderRadius: "4px",
  padding: "8px 12px",
  boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
  backdropFilter: "blur(6px)",
};

const successToast = (message) => {
  toast.success(message, {
    duration: 2000,
    style: {
      ...baseStyle,
      background: "rgba(34, 197, 94, 0.9)",
    },
    iconTheme: {
      primary: "#fff",
      secondary: "#15803d",
    },
  });
};

const errorToast = (message) => {
  toast.error(message, {
    duration: 2000,
    style: {
      ...baseStyle,
      background: "rgba(239, 68, 68, 0.9)",
    },
    iconTheme: {
      primary: "#fff",
      secondary: "#b91c1c",
    },
  });
};

const alertToast = (message) => {
  toast(message, {
    duration: 2000,
    style: baseStyle,
  });
};

export { successToast, errorToast, alertToast };