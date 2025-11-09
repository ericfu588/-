import { app } from '../firebaseConfig';
import { 
    getAuth, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword,
    updatePassword as authUpdatePassword
} from "firebase/auth";
import { 
    getFirestore, 
    collection, 
    doc, 
    getDoc, 
    getDocs, 
    setDoc, 
    addDoc, 
    updateDoc, 
    deleteDoc, 
    query, 
    where,
    writeBatch,
    collectionGroup,
} from "firebase/firestore";
import { User, ReportEvent, Organization, Contact, Permissions } from '../types';

const auth = getAuth(app);
const db = getFirestore(app);

const USERS_COLLECTION = 'users';
const EVENTS_COLLECTION = 'events';
const ORGANIZATIONS_COLLECTION = 'organizations';
const CONTACTS_COLLECTION = 'contacts';


// --- Auth ---
// Firebase Auth uses email for username. We'll adapt our logic.
export const login = async (username: string, password?: string): Promise<User | null> => {
    if (!password) return null;
    // Firebase Auth requires an email format, but we can append a dummy domain if usernames are not emails.
    const email = username.includes('@') ? username : `${username}@example.com`;
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const userDoc = await getDoc(doc(db, USERS_COLLECTION, userCredential.user.uid));
    if (userDoc.exists()) {
        return { id: userDoc.id, ...userDoc.data() } as User;
    }
    return null;
};

export const registerUser = async (userData: Partial<User> & Pick<User, 'name' | 'username' | 'password'>): Promise<void> => {
    if (!userData.username || !userData.password || !userData.name) {
        throw new Error("姓名、帳號和密碼為必填欄位");
    }
    const email = userData.username.includes('@') ? userData.username : `${userData.username}@example.com`;
    
    // Check if username already exists in Firestore (since Auth doesn't expose a direct check)
    const q = query(collection(db, USERS_COLLECTION), where("username", "==", userData.username));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
        throw new Error("此使用者帳號已被註冊");
    }

    const userCredential = await createUserWithEmailAndPassword(auth, email, userData.password);
    const uid = userCredential.user.uid;

    const newUser: Omit<User, 'id'|'password'> = {
        username: userData.username,
        name: userData.name,
        employeeId: userData.employeeId || '',
        department: userData.department || '',
        phone: userData.phone || '',
        extension: userData.extension || '',
        permissions: { canViewGeneralQuery: false, canManageAccounts: false, canManageCustomers: false },
    };

    await setDoc(doc(db, USERS_COLLECTION, uid), newUser);
};

// --- Users ---
export const getUsers = async (): Promise<User[]> => {
    const querySnapshot = await getDocs(collection(db, USERS_COLLECTION));
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
};

export const updateUser = async (userData: User): Promise<void> => {
    const userRef = doc(db, USERS_COLLECTION, userData.id);
    const { id, password, ...dataToUpdate } = userData;

    // If a new password is provided and a user is currently logged in, update it.
    // This part is tricky without the user's current credentials. For admin updates, we separate it.
    if (password && auth.currentUser && auth.currentUser.uid === id) {
        try {
            await authUpdatePassword(auth.currentUser, password);
        } catch (error) {
            console.error("Password update in Auth failed. This usually requires recent login.", error);
            // Decide if you want to stop the whole update or just log the error.
            // For now, we'll continue to update Firestore data.
        }
    }
    await updateDoc(userRef, dataToUpdate);
};

export const addUser = async (userData: Partial<User>): Promise<void> => {
    // This flow is now handled by `registerUser`.
    // An admin-initiated creation would be more complex, involving Firebase Admin SDK on a backend.
    // For a client-only app, we use the standard registration flow.
    if (!userData.username || !userData.password || !userData.name) {
        throw new Error("Username, password, and name are required.");
    }
    // Note: This creates an authenticated user but they aren't logged in.
    await registerUser(userData as any);
    // If admin needs to set permissions, they must do it via the AccountManagement screen after creation.
};

export const deleteUser = async (userId: string): Promise<void> => {
    // Deleting a user from Auth is a protected action, typically done via a backend with Admin SDK.
    // On the client, we can delete their data, but not their Auth entry without them being logged in.
    // For this simulation, we'll just delete their Firestore data.
    // In a real app, this would be a cloud function.
    await deleteDoc(doc(db, USERS_COLLECTION, userId));
    // Also delete their events
    const eventsQuery = query(collection(db, USERS_COLLECTION, userId, EVENTS_COLLECTION));
    const eventsSnapshot = await getDocs(eventsQuery);
    const batch = writeBatch(db);
    eventsSnapshot.docs.forEach(d => batch.delete(d.ref));
    await batch.commit();
};

// --- Events (Weekly Report) ---
export const getEvents = async (userId: string, weekId: string): Promise<ReportEvent[]> => {
    const eventsRef = collection(db, USERS_COLLECTION, userId, EVENTS_COLLECTION);
    const q = query(eventsRef, where("weekId", "==", weekId));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ReportEvent));
};

export const addEvent = async (userId: string, eventData: Omit<ReportEvent, 'id'|'userId'>): Promise<void> => {
    const eventsRef = collection(db, USERS_COLLECTION, userId, EVENTS_COLLECTION);
    await addDoc(eventsRef, { ...eventData, createdAt: new Date(), updatedAt: new Date() });
};

export const updateEvent = async (userId: string, eventData: ReportEvent): Promise<void> => {
    const eventRef = doc(db, USERS_COLLECTION, userId, EVENTS_COLLECTION, eventData.id);
    const { id, ...dataToUpdate } = eventData;
    await updateDoc(eventRef, { ...dataToUpdate, updatedAt: new Date() });
};

export const deleteEvent = async (userId: string, eventId: string): Promise<void> => {
    const eventRef = doc(db, USERS_COLLECTION, userId, EVENTS_COLLECTION, eventId);
    await deleteDoc(eventRef);
};


// --- Organizations & Contacts ---
export const getOrganizations = async (): Promise<Organization[]> => {
    const orgsRef = collection(db, ORGANIZATIONS_COLLECTION);
    const orgsSnapshot = await getDocs(orgsRef);
    const orgs = orgsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), contacts: [] } as Organization));

    // Fetch all contacts in one go for efficiency
    const contactsSnapshot = await getDocs(collectionGroup(db, CONTACTS_COLLECTION));
    const contactsByOrg: { [key: string]: Contact[] } = {};

    contactsSnapshot.forEach(contactDoc => {
        const orgId = contactDoc.ref.parent.parent!.id;
        if (!contactsByOrg[orgId]) {
            contactsByOrg[orgId] = [];
        }
        contactsByOrg[orgId].push({ id: contactDoc.id, ...contactDoc.data() } as Contact);
    });
    
    orgs.forEach(org => {
        if (contactsByOrg[org.id]) {
            org.contacts = contactsByOrg[org.id];
        }
    });

    return orgs;
};

export const updateOrganization = async (orgData: Organization): Promise<void> => {
    const { id, contacts, ...data } = orgData;
    const orgRef = doc(db, ORGANIZATIONS_COLLECTION, id);
    await updateDoc(orgRef, data);
};

export const addOrganization = async (orgData: Pick<Organization, 'id' | 'name'>): Promise<void> => {
    const orgRef = doc(db, ORGANIZATIONS_COLLECTION, orgData.id);
    const docSnap = await getDoc(orgRef);
    if (docSnap.exists()) {
         throw new Error("Organization code already exists.");
    }
    await setDoc(orgRef, { name: orgData.name });
};

export const deleteOrganization = async (orgId: string): Promise<void> => {
    const batch = writeBatch(db);
    // Delete contacts subcollection
    const contactsRef = collection(db, ORGANIZATIONS_COLLECTION, orgId, CONTACTS_COLLECTION);
    const contactsSnapshot = await getDocs(contactsRef);
    contactsSnapshot.docs.forEach(d => batch.delete(d.ref));
    
    // Delete the organization doc
    const orgRef = doc(db, ORGANIZATIONS_COLLECTION, orgId);
    batch.delete(orgRef);

    await batch.commit();
};

export const addContact = async (orgId: string, contactData: Omit<Contact, 'id'>): Promise<void> => {
    const contactsRef = collection(db, ORGANIZATIONS_COLLECTION, orgId, CONTACTS_COLLECTION);
    await addDoc(contactsRef, contactData);
};

export const updateContact = async (orgId: string, contactData: Contact): Promise<void> => {
    const { id, ...data } = contactData;
    const contactRef = doc(db, ORGANIZATIONS_COLLECTION, orgId, CONTACTS_COLLECTION, id);
    await updateDoc(contactRef, data);
};

export const deleteContact = async (orgId: string, contactId: string): Promise<void> => {
    const contactRef = doc(db, ORGANIZATIONS_COLLECTION, orgId, CONTACTS_COLLECTION, contactId);
    await deleteDoc(contactRef);
};
