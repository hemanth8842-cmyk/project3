sap.ui.define([], function () {
    "use strict";

    const ENTITY = "/Orders"; 
    const _read = (oModel, sPath, mParams = {}) =>
        new Promise((resolve, reject) => {
            if (!oModel) {
                reject(new Error("OData model not available"));
                return;
            }

            oModel.read(sPath, {
                ...mParams,
                success: resolve,
                error: reject
            });
        });

    const _uniqueSorted = (aData = [], sField) =>
        [...new Set(aData.map(item => item?.[sField]).filter(Boolean))].sort();

    return {

        getOrders(oModel, mParams) {
            return _read(oModel, ENTITY, mParams);
        },

        getCountries(oModel) {
            return this.getOrders(oModel, {
                urlParameters: { $select: "ShipCountry" }
            }).then(oData =>
                _uniqueSorted(oData?.results, "ShipCountry")
            );
        }

    };
});