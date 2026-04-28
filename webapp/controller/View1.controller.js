sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "sap/ui/core/Item",
    "sap/ui/model/json/JSONModel",
    "project3/formatter/formatter",
    "project3/service/service"
], (Controller, Filter, FilterOperator, Sorter, Item, JSONModel, formatter, service) => {
    "use strict";
    return Controller.extend("project3.controller.View1", {
        formatter,
        onInit() {
            this.oTable = this.byId("ordersTable");
            this._top = this.oTable.getGrowingThreshold();
            const oView = this.getView();
            const oViewModel = new JSONModel({ busy: false });
            oView.setModel(oViewModel, "appView");
            const oTemplate = this.oTable.getBindingInfo("items").template;
            this.oTable.bindItems({
                path: "/Orders",
                parameters: {
                    $top: this._top,
                    $skip: 0,
                    $select: "OrderID,CustomerID,EmployeeID,OrderDate,RequiredDate,ShipCountry,Freight"
                },
                sorter: [
                    new Sorter("ShipCountry", false, true),
                    new Sorter("OrderDate", true),
                    new Sorter("Freight", false)
                ],
                template: oTemplate
            });
            const oModel = this.getOwnerComponent().getModel();
            if (!oModel) {
                console.error("Model not found!");
                return;
            }
            oViewModel.setProperty("/busy", true);
            const oSelect = this.byId("countrySelect");
            service.getCountries(oModel)
                .then(aCountries => {
                    aCountries.forEach(c =>
                        oSelect.addItem(new Item({ key: c, text: c }))
                    );
                })
                .finally(() => {
                    oViewModel.setProperty("/busy", false);
                });
        },
        onUpdateFinished(oEvent) {
            const oSource = oEvent.getSource();
            const iLoaded = oSource.getItems().length;
            const iTotal = oEvent.getParameter("total");
            if (iLoaded < iTotal) {
                this.oTable.getBinding("items").changeParameters({
                    $skip: iLoaded,
                    $top: this._top
                });
            }
        },
        onFilterChange() {
            const get = id => this.byId(id);
            const sOrderId = get("orderIdSearch").getValue();
            const sCountry = get("countrySelect").getSelectedKey();
            const fMin = parseFloat(get("freightMin").getValue());
            const fMax = parseFloat(get("freightMax").getValue());
            const dFrom = get("dateFrom").getDateValue();
            const dTo = get("dateTo").getDateValue();
            const addFilter = (field, op, ...vals) =>
                new Filter(field, FilterOperator[op], ...vals);
            const aFilters = [
                sOrderId && !isNaN(sOrderId) && addFilter("OrderID", "EQ", parseInt(sOrderId)),
                sCountry && addFilter("ShipCountry", "EQ", sCountry),
                fMin && fMax ? addFilter("Freight", "BT", fMin, fMax)
                    : fMin ? addFilter("Freight", "GE", fMin)
                        : fMax ? addFilter("Freight", "LE", fMax)
                            : null,
                dFrom && dTo ? addFilter("OrderDate", "BT", dFrom, dTo)
                    : dFrom ? addFilter("OrderDate", "GE", dFrom)
                        : dTo ? addFilter("OrderDate", "LE", dTo)
                            : null
            ].filter(Boolean);
            this.oTable.getBinding("items").filter(aFilters);
        },
        onResetFilters() {
            ["orderIdSearch", "countrySelect", "freightMin", "freightMax", "dateFrom", "dateTo"]
                .forEach(id => {
                    const ctrl = this.byId(id);
                    ctrl.setValue ? ctrl.setValue("") : ctrl.setSelectedKey("");
                });
            this.oTable.getBinding("items").filter([]);
        },
        onPersonalize() {
            if (!this._oDialog) {
                this._oDialog = new sap.m.Dialog({
                    title: "Select Columns",
                    contentWidth: "300px",
                    content: [
                        new sap.m.List({
                            mode: "MultiSelect",
                            items: this._createColumnItems()
                        })
                    ],
                    beginButton: new sap.m.Button({
                        text: "OK",
                        press: () => {
                            this._applyColumnVisibility();
                            this._oDialog.close();
                        }
                    }),
                    endButton: new sap.m.Button({
                        text: "Cancel",
                        press: () => this._oDialog.close()
                    })
                });
                this.getView().addDependent(this._oDialog);
            }
            this._oDialog.open();
        },
        _createColumnItems() {
            return this.oTable.getColumns().map(col =>
                new sap.m.StandardListItem({
                    title: col.getHeader().getText(),
                    selected: col.getVisible()
                }).data("column", col)
            );
        },
        _applyColumnVisibility() {
            this._oDialog.getContent()[0].getItems().forEach(item =>
                item.data("column").setVisible(item.getSelected())
            );
        },
        _getLocalData() {
            return this.getView().getModel().getProperty("/Orders");
        },
        _updateLocalData(aData) {
            this.getView().getModel().setProperty("/Orders", aData);
        },
        onDeleteRow(oEvent) {
            const oContext = oEvent.getSource().getBindingContext();
            const oBinding = this.oTable.getBinding("items");
            const aContexts = oBinding.getContexts();
            const iIndex = aContexts.indexOf(oContext);
            if (iIndex === -1) return;
            const aData = aContexts.map(c => c.getObject());
            aData.splice(iIndex, 1);
            this.getView().setModel(new JSONModel({ Orders: aData }));
            this.oTable.bindItems({
                path: "/Orders",
                template: this.oTable.getBindingInfo("items").template
            });
            sap.m.MessageToast.show("Row deleted (simulated)");
        },
        onEditRow(oEvent) {
            const oContext = oEvent.getSource().getBindingContext();
            const oModel = oContext.getModel();
            const sPath = oContext.getPath();

            if (!this._oEditDialog) {
                this._oEditDialog = new sap.m.Dialog({
                    title: "Edit Order",
                    content: [
                        new sap.m.Input({ value: "{OrderID}", editable: false }),
                        new sap.m.Input({ value: "{CustomerID}" }),
                        new sap.m.Input({ value: "{ShipCountry}" }),
                        new sap.m.Input({ value: "{Freight}" })
                    ],
                    beginButton: new sap.m.Button({
                        text: "Save",
                        press: () => {
                            const oCtx = this._oEditDialog.getBindingContext();
                            const sPath = oCtx.getPath();
                            const oModel = oCtx.getModel();
                            const inputs = this._oEditDialog.getContent();
                            let oData = oModel.getProperty(sPath);
                            oData.CustomerID = inputs[1].getValue();
                            oData.ShipCountry = inputs[2].getValue();
                            oData.Freight = parseFloat(inputs[3].getValue());
                            if (inputs[2]) {
                                oData.EmployeeID = oData.EmployeeID;
                            }
                            oModel.setProperty(sPath, oData);
                            this._oEditDialog.close();
                            sap.m.MessageToast.show("Updated");
                        }
                    }),
                    endButton: new sap.m.Button({
                        text: "Cancel",
                        press: () => this._oEditDialog.close()
                    })
                });
                this.getView().addDependent(this._oEditDialog);
            }
            this._oEditDialog.setBindingContext(oContext);
            this._oEditDialog.open();
        }
    });
});