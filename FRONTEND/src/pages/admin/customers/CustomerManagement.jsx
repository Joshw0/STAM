
import React, { useEffect, useState } from "react";

import {
    Link,
    useParams
} from "react-router-dom";

import {
    CheckCircle2,
    ShieldCheck,
    Ban,
    UserCheck,
    AlertTriangle,
    RefreshCw,
    ArrowLeft,
    Clock
} from "lucide-react";

import adminCustomerApi from "../../../services/adminCustomerApi";

import "./Customers.css";


function CustomerManagement() {

    const { id } = useParams();

    const [customer, setCustomer] = useState(null);

    const [history, setHistory] = useState([]);

    const [action, setAction] = useState("");

    const [reason, setReason] = useState("");

    const [internalNote, setInternalNote] = useState("");

    const [loading, setLoading] = useState(true);

    const [submitting, setSubmitting] = useState(false);

    const [confirmOpen, setConfirmOpen] = useState(false);

    const [error, setError] = useState("");

    const [message, setMessage] = useState("");


    const fetchData = async () => {

        try {

            setLoading(true);

            const [customerResponse, historyResponse] =
                await Promise.all([

                    adminCustomerApi.getCustomer(id),

                    adminCustomerApi.getHistory(id)

                ]);

            setCustomer(customerResponse.data.customer);

            setHistory(
                historyResponse.data.results?.history || []
            );

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to load account information."
            );

        } finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        fetchData();

    }, [id]);


    const actionInfo = {

        activate: {
            title: "Activate Account",
            description:
                "Restore customer access to the STAM marketplace.",
            icon: UserCheck
        },

        restrict: {
            title: "Restrict Account",
            description:
                "Block purchases and reviews while retaining access to owned games.",
            icon: ShieldCheck
        },

        deactivate: {
            title: "Deactivate Account",
            description:
                "Disable account login and revoke active authentication tokens.",
            icon: Ban
        }

    };


    const confirmAction = async () => {

        if (!action || reason.trim().length < 5) {

            setError("Please provide a valid reason.");

            return;
        }

        try {

            setSubmitting(true);

            setError("");

            const response = await adminCustomerApi.updateAccount(
                id,
                {
                    action,
                    reason: reason.trim(),
                    internal_note: internalNote.trim()
                }
            );

            setMessage(response.data.message);

            setConfirmOpen(false);

            setAction("");

            setReason("");

            setInternalNote("");

            await fetchData();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                err.response?.data?.errors?.reason?.[0] ||
                err.response?.data?.detail ||
                "Unable to update account."
            );

        } finally {

            setSubmitting(false);

        }

    };


    if (loading) {

        return (
            <div className="customer-loading">
                <RefreshCw className="loading-spin"/>
                Loading account...
            </div>
        );

    }


    if (!customer) {

        return (
            <div className="customer-error">
                {error || "Customer not found."}
            </div>
        );

    }


    const status = customer.account_status;


    return (

        <div className="customer-page">

            <div className="customer-breadcrumb">

                <Link to="/admin/dashboard">Dashboard</Link>

                <span>/</span>

                <Link to="/admin/customers">Customers</Link>

                <span>/</span>

                <Link to={`/admin/customers/${id}`}>
                    {customer.full_name}
                </Link>

                <span>/</span>

                <span>Account Actions</span>

            </div>


            <div className="customer-page-heading">

                <h1>Customer Account Management</h1>

                <p>
                    Manage account permissions and moderation history.
                </p>

            </div>


            <section className="customer-detail-header">

                <div className="customer-detail-avatar">
                    {customer.full_name.charAt(0).toUpperCase()}
                </div>

                <div className="customer-detail-title">

                    <h2>{customer.full_name}</h2>

                    <span>{customer.email}</span>

                    <small>
                        CUS-{String(customer.id).padStart(5, "0")}
                    </small>

                </div>

                <span className={`customer-status status-${status}`}>
                    {status}
                </span>

            </section>


            {message && (
                <div className="customer-success">
                    <CheckCircle2 size={19}/>
                    {message}
                </div>
            )}


            {error && (
                <div className="customer-error">
                    {error}
                </div>
            )}


            <section className="customer-detail-card">

                <h2>Account Actions</h2>

                <p className="customer-info-text">
                    Select an action and provide a reason.
                    All confirmed actions will be recorded
                    in the audit history.
                </p>


                <div className="customer-action-grid">

                    {Object.entries(actionInfo).map(
                        ([key, info]) => {

                            const Icon = info.icon;

                            return (

                                <button
                                    key={key}
                                    type="button"
                                    className={`customer-action-option ${
                                        action === key ? "selected" : ""
                                    } action-${key}`}
                                    onClick={() => {
                                        setAction(key);
                                        setError("");
                                        setConfirmOpen(false);
                                    }}
                                >

                                    <Icon size={23}/>

                                    <strong>{info.title}</strong>

                                    <span>{info.description}</span>

                                </button>

                            );

                        }
                    )}

                </div>


                <div className="customer-moderation-fields">

                    <div>

                        <label>Reason for Action *</label>

                        <textarea
                            rows="3"
                            value={reason}
                            onChange={e => setReason(e.target.value)}
                            placeholder="Enter the reason for this account action..."
                        />

                    </div>


                    <div>

                        <label>Internal Admin Note</label>

                        <textarea
                            rows="3"
                            value={internalNote}
                            onChange={e => setInternalNote(e.target.value)}
                            placeholder="Optional internal note..."
                        />

                    </div>

                </div>


                <div className="customer-action-footer">

                    <Link
                        to={`/admin/customers/${id}`}
                        className="customer-secondary-btn"
                    >
                        <ArrowLeft size={16}/>
                        Back to Profile
                    </Link>

                    <button
                        className="customer-primary-btn"
                        disabled={
                            !action ||
                            reason.trim().length < 5
                        }
                        onClick={() => setConfirmOpen(true)}
                    >
                        Review Action
                    </button>

                </div>

            </section>


            {confirmOpen && (

                <div className="customer-modal-backdrop">

                    <div className="customer-confirm-modal">

                        <AlertTriangle size={34}/>

                        <h2>
                            Confirm {actionInfo[action]?.title}
                        </h2>

                        <p>
                            Are you sure you want to
                            {` ${action} `}
                            the account belonging to
                            {" "}{customer.full_name}?
                        </p>

                        <p className="customer-confirm-reason">
                            Reason: {reason}
                        </p>

                        <div className="customer-modal-actions">

                            <button
                                className="customer-secondary-btn"
                                disabled={submitting}
                                onClick={() => setConfirmOpen(false)}
                            >
                                Cancel
                            </button>

                            <button
                                className="customer-primary-btn"
                                disabled={submitting}
                                onClick={confirmAction}
                            >
                                {submitting
                                    ? "Processing..."
                                    : "Confirm Action"}
                            </button>

                        </div>

                    </div>

                </div>

            )}


            <section className="customer-detail-card">

                <div className="customer-history-heading">

                    <h2>
                        <Clock size={19}/>
                        Account Activity History
                    </h2>

                    <button
                        onClick={fetchData}
                        className="customer-secondary-btn"
                    >
                        <RefreshCw size={15}/>
                        Refresh
                    </button>

                </div>


                {history.length === 0 ? (

                    <div className="customer-empty">
                        <Clock size={30}/>
                        <h3>No moderation history</h3>
                        <p>Account actions will appear here.</p>
                    </div>

                ) : (

                    <div className="customer-table-scroll">

                        <table className="customer-table">

                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Action</th>
                                    <th>Reason</th>
                                    <th>Admin</th>
                                    <th>New Status</th>
                                </tr>
                            </thead>

                            <tbody>

                                {history.map(log => (

                                    <tr key={log.id}>

                                        <td>
                                            {new Date(
                                                log.created_at
                                            ).toLocaleString("en-IN")}
                                        </td>

                                        <td>{log.action}</td>

                                        <td>{log.reason}</td>

                                        <td>@{log.admin_username}</td>

                                        <td>
                                            <span className={`customer-status status-${log.new_status}`}>
                                                {log.new_status}
                                            </span>
                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </section>

        </div>

    );

}

export default CustomerManagement;
