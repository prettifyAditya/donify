"use client";

import { useState } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

const CustomDatePicker = ({
    type = "date",
    value = null,
    onChange,
    placeholder = "Select Date",
    dateFormat = "dd-MM-yyyy",
    minDate,
    maxDate,
    disabled = false,
    className = "",
    isClearable = true,
}) => {
    const [selectedDate, setSelectedDate] = useState(
        type === "range" ? [null, null] : null
    );

    const handleChange = (date) => {
        if (onChange) {
            onChange(date);
        } else {
            setSelectedDate(date);
        }
    };

    const currentValue = value !== null ? value : selectedDate;

    return (
        <div className={`custom-datepicker ${className}`}>
            <DatePicker
                selected={type === "date" ? currentValue : undefined}
                startDate={type === "range" ? currentValue?.[0] : undefined}
                endDate={type === "range" ? currentValue?.[1] : undefined}
                selectsRange={type === "range"}
                onChange={handleChange}
                dateFormat={dateFormat}
                placeholderText={placeholder}
                minDate={minDate}
                maxDate={maxDate}
                disabled={disabled}
                isClearable={isClearable}
                showYearDropdown
                scrollableYearDropdown
                yearDropdownItemNumber={100}
                showMonthDropdown
                dropdownMode="select"
            />
        </div>
    );
};

export default CustomDatePicker;