sap.ui.define([], () => {
    "use strict";

    const _thresholds = {
        Freight: [
            { limit: 50, state: "Success", text: "Low" },
            { limit: 100, state: "Warning", text: "Medium" },
            { state: "Error", text: "High" }
        ],
        Delivery: [
            { limit: 5, state: "Error", text: "Delayed" },
            { limit: 15, state: "Warning", text: "At Risk" },
            { state: "Success", text: "On Time" }
        ]
    };

    const _dateConfig = {
        locale: "en-GB",
        options: { day: "2-digit", month: "short", year: "numeric" }
    };

    const _resolve = (type, value) =>
        _thresholds[type].find(b => b.limit === undefined || value < b.limit);

    return {

        formatOrderDate(dVal) {
            if (!dVal) return "";
            return new Intl.DateTimeFormat(
                _dateConfig.locale,
                _dateConfig.options
            ).format(new Date(dVal));
        },

        formatFreightText(fVal) {
            const v = parseFloat(fVal);
            return `${_resolve("Freight", v).text} (${v.toFixed(2)})`;
        },

        formatFreightState(fVal) {
            return _resolve("Freight", parseFloat(fVal)).state;
        },

        formatDeliveryText(sOrderDate, sRequiredDate) {
            if (!sOrderDate || !sRequiredDate) return "Unknown";
            const diff = (new Date(sRequiredDate) - new Date(sOrderDate)) / 864e5;
            return _resolve("Delivery", diff).text;
        },

        formatDeliveryStatus(sOrderDate, sRequiredDate) {
            if (!sOrderDate || !sRequiredDate) return "None";
            const diff = (new Date(sRequiredDate) - new Date(sOrderDate)) / 864e5;
            return _resolve("Delivery", diff).state;
        }

    };
});