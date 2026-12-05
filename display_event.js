let allEvents = [];
let filteredEvents = [];
let currentPage = 1;
const EVENTS_PER_PAGE = 5;

document.addEventListener('DOMContentLoaded', async () => {
    const container = document.getElementById('events-container');

    try {
        const response = await fetch('http://localhost:3000/api/events');
        
        if (!response.ok) {
            throw new Error('Failed to fetch events from the server');
        }
        allEvents = await response.json();
        filteredEvents = allEvents;
        renderEventsPage(1);
    } catch (error) {
        console.error('Network error:', error);
        container.innerHTML = '<p style="color: red;">Could not load events. Ensure the server is running</p>';
    }
});
const searchInput = document.getElementById("search-input");
const searchButton = document.getElementById("search-button");
const filterSelect = document.getElementById("filter-select");
function filterAndSearchEvents() {
    const query = searchInput.value.toLowerCase().trim();
    const filterField = filterSelect.value;
    filteredEvents = allEvents.filter(event => {
        if (!query) return true;
        if (filterField === "") {
            return (
                String(event.EventName || "").toLowerCase().includes(query) ||
                String(event.HostName || "").toLowerCase().includes(query) ||
                String(event.EventLocation || "").toLowerCase().includes(query) ||
                String(event.EventTime || "").toLowerCase().includes(query)
            );
        }
        if (filterField === "Time") {
            return String(event.EventTime || "").toLowerCase().includes(query);
        }
        if (filterField === "Location") {
            return String(event.EventLocation || "").toLowerCase().includes(query);
        }
        return String(event[filterField] || "").toLowerCase().includes(query);
    });

    renderEventsPage(1);
}
searchButton.addEventListener("click", filterAndSearchEvents);
searchInput.addEventListener("input", filterAndSearchEvents);
filterSelect.addEventListener("change", filterAndSearchEvents);
function renderEventsPage(page) {
    const container = document.getElementById('events-container');
    let paginationContainer = document.getElementById('pagination-controls');
    if (!paginationContainer) {
        paginationContainer = document.createElement('div');
        paginationContainer.id = 'pagination-controls';
        paginationContainer.style.cssText = 'display: flex; gap: 10px; align-items: center; margin-top: 20px;';
    }
    container.innerHTML = '';

    if (filteredEvents.length === 0) {
        container.innerHTML = '<p>No matching events found</p>';
        paginationContainer.innerHTML = '';
        container.appendChild(paginationContainer);
        return;
    }
    currentPage = page;
    const totalPages = Math.ceil(filteredEvents.length / EVENTS_PER_PAGE);
    const startIndex = (currentPage - 1) * EVENTS_PER_PAGE;
    const eventsToShow = filteredEvents.slice(startIndex, startIndex + EVENTS_PER_PAGE);
    eventsToShow.forEach((event, index) => {
        const eventNumber = startIndex + index + 1;
        const formattedDate = new Date(event.EventDate).toLocaleDateString();
        let formattedTime = '';
        if (event.EventTime) {
            const timeString = String(event.EventTime);
            if (timeString.includes('T')) {
                formattedTime = timeString.split('T')[1].substring(0, 5);
            } else {
                formattedTime = timeString.substring(0, 5);
            }
        } else {
            formattedTime = 'N/A';
        }
        
        const eventCard = `
            <div class="event-card" data-event-id="${event.ID}" style="border: 1px solid #1311112d; padding: 15px; margin-bottom: 15px; border-radius: 5px;">
                <div style="font-weight: bold; color: #ddd3d3; margin-bottom: 5px;">Event # ${eventNumber} of ${filteredEvents.length}</div>
                <h2>${event.EventName}</h2>
                <div style="">
                    <p style="padding-top: 15px;"><strong>Hosted By:</strong> ${event.HostName}</p>
                    <p style="padding-top: 10px;"><strong>When:</strong> ${formattedDate} at ${formattedTime}</p>
                    <p style="padding-top: 10px;"><strong>Where:</strong> ${event.EventLocation}</p>
                    <p style="padding-top: 10px;"><strong>Description:</strong> ${event.EventDescription}</p>
                    <p style="font-size: 20px; padding-top: 25px;"><strong>Spots Available:</strong> ${event.SpotsAvailable ?? 30}</p>
                </div>
                <div style="margin-top: 10px;">
                    <button class="rsvp-button" style="border: none; padding: 10px 20px; cursor: pointer; border-radius: 5px;">RSVP</button>
                </div>
            </div>
        `;
        container.innerHTML += eventCard;
    });
    if (totalPages > 1) {
        paginationContainer.innerHTML = `
            <button onclick="renderEventsPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''} style="padding: 8px 14px; cursor: pointer; border-radius: 5px;">Previous</button>
            <span>Page ${currentPage} of ${totalPages}</span>
            <button onclick="renderEventsPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''} style="padding: 8px 14px; cursor: pointer; border-radius: 5px;">Next</button>
        `;
    } else {
        paginationContainer.innerHTML = '';
    }
    container.appendChild(paginationContainer);
}
document.addEventListener('click', async (e) => {
    
    if (e.target && e.target.classList.contains('rsvp-button')) {
        const card = e.target.closest('.event-card');
        const eventId = card.dataset.eventId;
        const eventName = card.querySelector('h2').innerText;

        document.getElementById('rsvp-modal').style.display = 'flex';
        document.getElementById('modal-event-id').value = eventId;
        document.getElementById('modal-event-title').innerText = `RSVP for: ${eventName}`;
    } 
    else if (e.target && (e.target.id === 'close-rsvp-btn' || e.target.classList.contains('close-modal'))) {
        closeRSVPModal();
    }
    else if (e.target && e.target.id === 'submit-rsvp-btn') {
        const eventId = document.getElementById('modal-event-id').value;
        const userName = document.getElementById('modal-user-name').value;
        const userEmail = document.getElementById('modal-user-email').value;

        if (!userName || !userEmail) {
            alert('Please fill out all fields!');
            return;
        }
        const registrationData = {
            eventId: parseInt(eventId),
            userName: userName,
            userEmail: userEmail
        };
        try {
            const response = await fetch('http://localhost:3000/api/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(registrationData)
            });
            const result = await response.json();
            if (response.ok) {
                alert(result.message);
                closeRSVPModal();
                window.location.reload();
            } else {
                alert('Error: ' + result.error);
            }
        } catch (error) {
            console.error('Network error:', error);
            alert('Could not connect to the server.');
        }
    }
});
function closeRSVPModal() {
    document.getElementById('rsvp-modal').style.display = 'none';
    document.getElementById('modal-user-name').value = '';
    document.getElementById('modal-user-email').value = '';
}
