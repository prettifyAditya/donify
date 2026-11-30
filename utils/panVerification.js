export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export const PAN_VERIFY_DELAY_MS = 1000;

export const formatDOBForPAN = (value) => {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
};

export const getDOBValidationError = (
  value,
  { required = false, minAge, maxAge } = {},
) => {
  if (!value) return required ? "Please select your Date of Registration." : "";

  const dob = new Date(value);
  if (Number.isNaN(dob.getTime())) return "Please enter a valid date of birth.";
  if (dob > new Date()) return "Date of Registration cannot be in the future.";

  if (minAge != null || maxAge != null) {
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    if (minAge != null && age < minAge) {
      return `You must be at least ${minAge} years old.`;
    }
    if (maxAge != null && age > maxAge) {
      return "Please enter a valid Date of Registration.";
    }
  }

  return "";
};

export const verifyPAN = async ({ pan, name, dob, isOrganization = false }) => {
  const response = await fetch("/api/verify-pan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      pan,
      name,
      dob: formatDOBForPAN(dob),
      isOrganization,
    }),
  });

  return response.json();
};