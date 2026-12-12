# **LabKit - Vibe Coding Practical Assessment** 

Build and deploy a web app that lets students borrow lab equipment and return it on time. 

|**Time allowed**|**Mode**|**Level**|**Maximum marks**|
|---|---|---|---|
|3 hours|Individual|Easy to medium|100|



## **Context** 

Students often need items such as Arduino boards, sensors and multimeters for their projects. The lab records borrowing in a paper register. Students do not know what is available, and the lab staff find it hard to track who has not returned an item. 

## **Build challenge** 

Create a responsive web application called **LabKit** . Students browse equipment, request items and track their requests. Lab staff approve requests and record returns. 

### **A. Equipment list** 

- Show at least 10 items with name, category, total units and available units. 

- Provide search by name, a category filter and an "available only" filter. 

- Mark items with no available units as **Out of Stock** and block requests for them. 

### **B. Borrow request** 

- Ask for student name, roll number, item, quantity, borrow date and return date. Reject empty or invalid entries. 

- Allow at most 2 units of one item per request, and never more than the available units. 

- The borrow date cannot be in the past. The return date must be 0 to 7 days after the borrow date. 

- A student may hold at most 3 active requests (Pending or Approved). 

- Block a second active request for the same item by the same student. 

### **C. My requests** 

- List the student's requests with request ID, item, quantity, dates and status. 

- Statuses are **Pending** , **Approved** , **Rejected** , **Returned** and **Cancelled** . 

- Allow cancellation only while the status is Pending. 

### **D. Lab desk (staff view)** 

- Let staff approve or reject Pending requests, and mark Approved requests as Returned. A login is not required. 

- Approval reduces the available units, and a return restores them. 

- Block approval if enough units are no longer available. 

### **E. Overdue and fine** 

- Mark an Approved request as **Overdue** when today is after its return date. 

- Show a fine of Rs. 10 for each day late, and keep the final fine after the return. 

- Provide a "today's date" setting so that evaluators can test overdue cases. 

- Data must remain after the page is refreshed. 

## **Design expectations** 

- Clean and consistent interface that works on mobile and desktop. 

- Simple navigation between Equipment, Request, My Requests and Lab Desk. 

- Clear success and error messages. 

## **Tools** 

You may use any AI tool, such as ChatGPT, Claude, Gemini, Lovable, Bolt.new, Cursor or GitHub Copilot. Any technology stack is allowed. A backend is optional, and browser local storage is enough. 

## **Optional enhancements** 

- Dashboard showing items issued, overdue requests and the most borrowed item. 

- Export request history as a CSV file. 

- Dark mode. 

## **Deployment and submission** 

Submit a working public link within the 3 hours. You may deploy on Vercel, Netlify, GitHub Pages or any similar platform. 

- Share the live link, which must open without any sign-in. Check it in a private or incognito window. 

- Share the source code as a GitHub repository or ZIP file. 

- Add a short note listing completed features, AI tools used and known issues. 

## **Rules** 

- Work individually. Do not copy another student's project. 

- Be ready to demonstrate the app and explain your logic and design choices. 

## **Marking scheme** 

|**Area**|**Marks**|
|---|---|
|Equipment list, search and filters|15|
|Borrow request validation|20|
|My requests and cancellation|10|
|Lab desk and stock updates|20|
|Overdue and fine|10|
|Design and responsiveness|10|
|Deployment and submission|5|
|Demo and explanation|10|
|Total|100|



Working features and correct handling of invalid actions matter more than appearance. 

