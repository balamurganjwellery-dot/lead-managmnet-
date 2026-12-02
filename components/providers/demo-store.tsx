"use client";

import React, { createContext, useContext, useState } from "react";
import {
  CallActivity,
  CallOutcome,
  Lead,
  LeadStatus,
  OnlinePresenceReview,
  ProfileConfirmationStatus,
  TeamMember,
  UserRole,
} from "@/types";
import { DEMO_TEAM, INITIAL_DEMO_LEADS } from "@/lib/demo-data";

interface LogCallInput {
  leadId: string;
  outcome: CallOutcome;
  leadStatus: LeadStatus;
  remarks: string;
  nextFollowUpDate?: string;
}

interface DemoStoreContextValue {
  currentUser: TeamMember;
  teamMembers: TeamMember[];
  leads: Lead[];
  isAuthenticated: boolean;
  loginDemo: (role: UserRole, operatorId?: string) => void;
  logoutDemo: () => void;
  logCallActivity: (input: LogCallInput) => CallActivity;
  updatePresenceReview: (leadId: string, review: OnlinePresenceReview) => void;
  confirmSocialProfile: (
    leadId: string,
    platform: "instagram" | "facebook",
    status: ProfileConfirmationStatus
  ) => void;
  resetDemoData: () => void;
}

const DemoStoreContext = createContext<DemoStoreContextValue | null>(null);

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  // Default to Operator 1 (Rahul Sharma) for instant mobile workflow preview
  const [currentUser, setCurrentUser] = useState<TeamMember>(DEMO_TEAM[2]);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const [leads, setLeads] = useState<Lead[]>(INITIAL_DEMO_LEADS);

  const loginDemo = (role: UserRole, operatorId?: string) => {
    if (role === "FOUNDER") {
      setCurrentUser(DEMO_TEAM[0]);
    } else if (role === "CO_FOUNDER") {
      setCurrentUser(DEMO_TEAM[1]);
    } else {
      const op =
        DEMO_TEAM.find((m) => m.id === operatorId && m.role === "OPERATOR") ||
        DEMO_TEAM[2];
      setCurrentUser(op);
    }
    setIsAuthenticated(true);
  };

  const logoutDemo = () => {
    setIsAuthenticated(false);
  };

  const logCallActivity = (input: LogCallInput): CallActivity => {
    const newCall: CallActivity = {
      id: `call-${Date.now()}`,
      leadId: input.leadId,
      operatorId: currentUser.id,
      operatorName: currentUser.name,
      outcome: input.outcome,
      leadStatus: input.leadStatus,
      remarks: input.remarks.trim(),
      nextFollowUpDate: input.nextFollowUpDate || undefined,
      createdAt: new Date().toISOString(),
    };

    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== input.leadId) return lead;
        return {
          ...lead,
          leadStatus: input.leadStatus,
          lastRemarks: input.remarks.trim() || lead.lastRemarks,
          nextFollowUpDate: input.nextFollowUpDate || lead.nextFollowUpDate,
          callHistory: [newCall, ...lead.callHistory],
        };
      })
    );

    return newCall;
  };

  const updatePresenceReview = (
    leadId: string,
    review: OnlinePresenceReview
  ) => {
    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        return {
          ...lead,
          review: {
            ...review,
            reviewedAt: new Date().toISOString(),
            reviewedBy: currentUser.name,
          },
        };
      })
    );
  };

  const confirmSocialProfile = (
    leadId: string,
    platform: "instagram" | "facebook",
    status: ProfileConfirmationStatus
  ) => {
    setLeads((prev) =>
      prev.map((lead) => {
        if (lead.id !== leadId) return lead;
        if (platform === "instagram") {
          return { ...lead, instagramConfirmation: status };
        }
        return { ...lead, facebookConfirmation: status };
      })
    );
  };

  const resetDemoData = () => {
    setLeads(INITIAL_DEMO_LEADS);
  };

  return (
    <DemoStoreContext.Provider
      value={{
        currentUser,
        teamMembers: DEMO_TEAM,
        leads,
        isAuthenticated,
        loginDemo,
        logoutDemo,
        logCallActivity,
        updatePresenceReview,
        confirmSocialProfile,
        resetDemoData,
      }}
    >
      {children}
    </DemoStoreContext.Provider>
  );
}

export function useDemoStore() {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) {
    throw new Error("useDemoStore must be used inside DemoStoreProvider");
  }
  return ctx;
}
